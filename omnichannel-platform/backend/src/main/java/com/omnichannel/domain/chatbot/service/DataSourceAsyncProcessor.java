package com.omnichannel.domain.chatbot.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.omnichannel.domain.chatbot.dto.ApiTestResult;
import com.omnichannel.domain.chatbot.entity.*;
import com.omnichannel.domain.chatbot.repository.BotDataChunkRepository;
import com.omnichannel.domain.chatbot.repository.BotDataSourceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.ArrayDeque;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Queue;
import java.util.Set;
import java.util.UUID;

/**
 * Separate Spring bean to allow @Async proxying (avoids self-invocation bypass).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DataSourceAsyncProcessor {

    private static final int CHUNK_SIZE    = 600;
    private static final int CHUNK_OVERLAP = 100;
    private static final int CRAWL_TIMEOUT_MS = 10_000;

    private final BotDataSourceRepository sourceRepo;
    private final BotDataChunkRepository  chunkRepo;
    private final ObjectMapper             objectMapper;
    private final RemoteFileReader         remoteFileReader;

    @Async
    @Transactional
    public void processTextAsync(UUID sourceId, String text, String title) {
        BotDataSource source = sourceRepo.findById(sourceId).orElse(null);
        if (source == null) return;
        try {
            source.setStatus(BotDataSourceStatus.PROCESSING);
            sourceRepo.save(source);

            List<String> chunks = chunkText(text);
            saveChunks(source, chunks, title, null, 0);

            source.setStatus(BotDataSourceStatus.READY);
            source.setChunkCount(chunks.size());
            sourceRepo.save(source);
            log.info("[DataSource] Text source '{}' processed: {} chunks", source.getName(), chunks.size());
        } catch (Exception e) {
            log.error("[DataSource] Text processing failed for {}: {}", sourceId, e.getMessage());
            markFailed(source, e.getMessage());
        }
    }

    @Async
    @Transactional
    public void crawlUrlAsync(UUID sourceId, String url) {
        BotDataSource source = sourceRepo.findById(sourceId).orElse(null);
        if (source == null) return;
        try {
            source.setStatus(BotDataSourceStatus.PROCESSING);
            sourceRepo.save(source);

            PageContent page = fetchPage(url);

            List<String> chunks = chunkText(page.text());
            saveChunks(source, chunks, page.title(), url, 0);

            source.setStatus(BotDataSourceStatus.READY);
            source.setChunkCount(chunks.size());
            sourceRepo.save(source);
            log.info("[DataSource] URL '{}' crawled: {} chunks", url, chunks.size());
        } catch (Exception e) {
            log.error("[DataSource] Failed to crawl URL {}: {}", url, e.getMessage());
            markFailed(source, e.getMessage());
        }
    }

    @Async
    @Transactional
    public void crawlSiteAsync(UUID sourceId, String rootUrl, int maxPages) {
        BotDataSource source = sourceRepo.findById(sourceId).orElse(null);
        if (source == null) return;
        try {
            source.setStatus(BotDataSourceStatus.PROCESSING);
            sourceRepo.save(source);

            URI root = URI.create(rootUrl);
            String host = root.getHost();
            if (host == null || host.isBlank()) {
                throw new IllegalArgumentException("Invalid root URL");
            }

            Set<String> visited = new HashSet<>();
            Queue<String> queue = new ArrayDeque<>();
            queue.add(normalizeUrl(rootUrl));

            int chunkIndex = 0;
            int totalChunks = 0;
            int crawledPages = 0;

            while (!queue.isEmpty() && crawledPages < maxPages) {
                String url = queue.poll();
                if (!visited.add(url)) continue;

                try {
                    Document doc = Jsoup.connect(url)
                            .userAgent("OmniCRM-Bot/1.0")
                            .timeout(CRAWL_TIMEOUT_MS)
                            .get();

                    String title = doc.title();
                    String text = extractVisibleText(doc);
                    List<String> chunks = chunkText(text);
                    saveChunks(source, chunks, title, url, chunkIndex);
                    chunkIndex += chunks.size();
                    totalChunks += chunks.size();
                    crawledPages++;

                    // Discover next same-host links
                    for (Element a : doc.select("a[href]")) {
                        String abs = a.absUrl("href");
                        if (abs == null || abs.isBlank()) continue;
                        try {
                            String next = normalizeUrl(abs);
                            URI nextUri = URI.create(next);
                            if (host.equalsIgnoreCase(nextUri.getHost())
                                    && !visited.contains(next)
                                    && !isBinaryLikePath(nextUri.getPath())) {
                                queue.add(next);
                            }
                        } catch (Exception ignored) {
                        }
                    }
                } catch (Exception pageError) {
                    log.warn("[DataSource] Skip page {}: {}", url, pageError.getMessage());
                }
            }

            source.setStatus(BotDataSourceStatus.READY);
            source.setChunkCount(totalChunks);
            sourceRepo.save(source);
            log.info("[DataSource] Site crawl '{}' done: {} pages, {} chunks", rootUrl, crawledPages, totalChunks);
        } catch (Exception e) {
            log.error("[DataSource] Failed to crawl site {}: {}", rootUrl, e.getMessage());
            markFailed(source, e.getMessage());
        }
    }

    // ── Remote File (SFTP/FTP/FTPS) ───────────────────────────────────────────

    @Async
    @Transactional
    public void fetchRemoteFilesAsync(UUID sourceId) {
        BotDataSource source = sourceRepo.findById(sourceId).orElse(null);
        if (source == null) return;
        try {
            source.setStatus(BotDataSourceStatus.PROCESSING);
            sourceRepo.save(source);

            int port = source.getRemotePort() != null ? source.getRemotePort() : defaultPort(source.getRemoteProtocol());
            RemoteFileReader.RemoteFiles result = remoteFileReader.read(
                    source.getRemoteProtocol(), source.getRemoteHost(), port,
                    source.getRemoteUser(), source.getRemotePassword(), source.getRemoteKeyContent(), source.getRemotePath());

            if (!result.success()) {
                source.setRemoteConnectionStatus("FAILED");
                source.setRemoteConnectionTestedAt(java.time.LocalDateTime.now());
                markFailed(source, result.errorMessage());
                return;
            }

            source.setRemoteConnectionStatus("SUCCESS");
            source.setRemoteConnectionTestedAt(java.time.LocalDateTime.now());

            chunkRepo.deleteByDataSourceId(sourceId);
            int chunkIndex = 0;
            int totalChunks = 0;
            for (RemoteFileReader.RemoteFile file : result.files()) {
                List<String> chunks = chunkText(file.text());
                saveChunks(source, chunks, file.name(), null, chunkIndex);
                chunkIndex += chunks.size();
                totalChunks += chunks.size();
            }

            source.setStatus(BotDataSourceStatus.READY);
            source.setChunkCount(totalChunks);
            sourceRepo.save(source);
            log.info("[DataSource] Remote '{}' done: {} files, {} chunks", source.getName(), result.files().size(), totalChunks);
        } catch (Exception e) {
            log.error("[DataSource] Remote fetch failed for {}: {}", sourceId, e.getMessage());
            BotDataSource s = sourceRepo.findById(sourceId).orElse(null);
            if (s != null) {
                s.setRemoteConnectionStatus("FAILED");
                s.setRemoteConnectionTestedAt(java.time.LocalDateTime.now());
                markFailed(s, e.getMessage());
            }
        }
    }

    private int defaultPort(String protocol) {
        if ("FTP".equalsIgnoreCase(protocol) || "FTPS".equalsIgnoreCase(protocol)) return 21;
        return 22; // SFTP default
    }

    // ── API JSON ──────────────────────────────────────────────────────────────

    @Async
    @Transactional
    public void fetchApiJsonAsync(UUID sourceId) {
        BotDataSource source = sourceRepo.findById(sourceId).orElse(null);
        if (source == null) return;
        try {
            source.setStatus(BotDataSourceStatus.PROCESSING);
            sourceRepo.save(source);

            String responseBody = callApi(source);
            chunkRepo.deleteByDataSourceId(sourceId);

            // Try to chunk per item when the target node is a JSON array
            JsonNode root = objectMapper.readTree(responseBody);
            if (source.getApiJsonPath() != null && !source.getApiJsonPath().isBlank()) {
                for (String key : source.getApiJsonPath().trim().split("\\.")) {
                    if (root == null || root.isMissingNode()) break;
                    root = root.path(key);
                }
            }

            List<String> chunks;
            if (root != null && root.isArray() && root.size() > 0) {
                // One chunk per array item — cleaner for the AI to retrieve
                chunks = new ArrayList<>();
                int i = 1;
                for (JsonNode item : root) {
                    String itemText = jsonItemToText(item, i++).trim();
                    if (!itemText.isBlank()) chunks.add(itemText);
                }
            } else {
                // Scalar / object response — fall back to flat text + sliding window
                String text = jsonNodeToText(root != null ? root : objectMapper.readTree(responseBody), 0).trim();
                chunks = chunkText(text);
            }

            saveChunks(source, chunks, source.getName(), source.getApiUrl(), 0);
            source.setStatus(BotDataSourceStatus.READY);
            source.setChunkCount(chunks.size());
            sourceRepo.save(source);
            log.info("[DataSource] API JSON '{}' fetched: {} chunks", source.getName(), chunks.size());
        } catch (Exception e) {
            log.error("[DataSource] Failed to fetch API JSON for {}: {}", sourceId, e.getMessage());
            markFailed(source, e.getMessage());
        }
    }

    /** Renders a single JSON object/value as a readable key: value block for RAG. */
    private String jsonItemToText(JsonNode item, int index) {
        if (item == null || item.isNull()) return "";
        if (item.isValueNode()) return item.asText();
        StringBuilder sb = new StringBuilder();
        sb.append("[Mục ").append(index).append("]\n");
        flattenObjectInto(item, sb, "");
        return sb.toString();
    }

    private void flattenObjectInto(JsonNode node, StringBuilder sb, String prefix) {
        if (node.isObject()) {
            node.fields().forEachRemaining(entry -> {
                String key = prefix.isEmpty() ? entry.getKey() : prefix + "." + entry.getKey();
                JsonNode val = entry.getValue();
                if (val.isValueNode()) {
                    sb.append(entry.getKey()).append(": ").append(val.asText()).append("\n");
                } else if (val.isArray()) {
                    // Inline simple arrays as comma-separated; recurse complex ones
                    if (isSimpleArray(val)) {
                        StringBuilder arr = new StringBuilder();
                        val.forEach(v -> { if (arr.length() > 0) arr.append(", "); arr.append(v.asText()); });
                        sb.append(entry.getKey()).append(": ").append(arr).append("\n");
                    } else {
                        sb.append(entry.getKey()).append(":\n");
                        int i = 1;
                        for (JsonNode child : val) {
                            sb.append("  [").append(i++).append("] ");
                            flattenObjectInto(child, sb, "  ");
                        }
                    }
                } else if (val.isObject()) {
                    sb.append(entry.getKey()).append(": ");
                    flattenObjectInto(val, sb, key);
                }
            });
        } else if (node.isValueNode()) {
            sb.append(node.asText()).append("\n");
        }
    }

    private boolean isSimpleArray(JsonNode arr) {
        for (JsonNode n : arr) if (!n.isValueNode()) return false;
        return true;
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private List<String> chunkText(String text) {
        List<String> chunks = new ArrayList<>();
        if (text == null || text.isBlank()) return chunks;
        text = text.replaceAll("\\s{3,}", "\n\n").trim();
        int start = 0;
        while (start < text.length()) {
            int end = Math.min(start + CHUNK_SIZE, text.length());
            if (end < text.length()) {
                int breakAt = findBreakBefore(text, end);
                if (breakAt > start) end = breakAt;
            }
            String chunk = text.substring(start, end).trim();
            if (!chunk.isBlank()) chunks.add(chunk);

            // Stop when reaching the end; otherwise ensure the window moves forward.
            if (end >= text.length()) break;
            int nextStart = Math.max(end - CHUNK_OVERLAP, start + 1);
            if (nextStart <= start) break;
            start = nextStart;
        }
        return chunks;
    }

    private int findBreakBefore(String text, int pos) {
        for (int i = pos; i > pos - 150 && i > 0; i--) {
            char c = text.charAt(i);
            if (c == '\n' || c == '.' || c == '!' || c == '?') return i + 1;
        }
        return pos;
    }

    private void saveChunks(BotDataSource source, List<String> chunks, String title, String url, int startIndex) {
        List<BotDataChunk> entities = new ArrayList<>();
        for (int i = 0; i < chunks.size(); i++) {
            entities.add(BotDataChunk.builder()
                    .dataSource(source)
                    .chunkIndex(startIndex + i)
                    .content(chunks.get(i))
                    .sourceTitle(title)
                    .sourceUrl(url)
                    .build());
        }
        chunkRepo.saveAll(entities);
    }

    private PageContent fetchPage(String url) throws Exception {
        Document doc = Jsoup.connect(url)
                .userAgent("OmniCRM-Bot/1.0")
                .timeout(CRAWL_TIMEOUT_MS)
                .get();
        return new PageContent(doc.title(), extractVisibleText(doc));
    }

    private String extractVisibleText(Document doc) {
        for (Element el : doc.select("nav, footer, header, script, style, noscript, iframe, aside")) {
            el.remove();
        }
        return doc.body() != null ? doc.body().text() : "";
    }

    private String normalizeUrl(String url) {
        URI uri = URI.create(url.trim());
        String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase() : "https";
        String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";
        String path = uri.getPath() == null || uri.getPath().isBlank() ? "/" : uri.getPath();
        return URI.create(scheme + "://" + host + path).toString();
    }

    private boolean isBinaryLikePath(String path) {
        if (path == null) return false;
        String p = path.toLowerCase();
        return p.endsWith(".jpg") || p.endsWith(".jpeg") || p.endsWith(".png") || p.endsWith(".gif")
                || p.endsWith(".webp") || p.endsWith(".svg") || p.endsWith(".pdf") || p.endsWith(".zip")
                || p.endsWith(".rar") || p.endsWith(".mp4") || p.endsWith(".mp3") || p.endsWith(".ico");
    }

    private record PageContent(String title, String text) {
    }

    private void markFailed(BotDataSource source, String msg) {
        source.setStatus(BotDataSourceStatus.FAILED);
        source.setErrorMsg(msg != null && msg.length() > 500 ? msg.substring(0, 500) : msg);
        sourceRepo.save(source);
    }

    /** Makes HTTP GET or POST call to the configured API and returns the response body. */
    private String callApi(BotDataSource source) throws Exception {
        String url = source.getApiUrl();
        String method = source.getApiMethod() != null ? source.getApiMethod().toUpperCase() : "GET";

        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();

        HttpRequest.Builder requestBuilder = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(30))
                .header("Accept", "application/json");

        // Parse and apply custom headers
        if (source.getApiHeaders() != null && !source.getApiHeaders().isBlank()) {
            try {
                JsonNode headersNode = objectMapper.readTree(source.getApiHeaders());
                Iterator<Map.Entry<String, JsonNode>> fields = headersNode.fields();
                while (fields.hasNext()) {
                    Map.Entry<String, JsonNode> entry = fields.next();
                    requestBuilder.header(entry.getKey(), entry.getValue().asText());
                }
            } catch (Exception e) {
                log.warn("[DataSource] Could not parse apiHeaders JSON: {}", e.getMessage());
            }
        }

        if ("POST".equals(method)) {
            String body = source.getApiBody() != null ? source.getApiBody() : "{}";
            requestBuilder.POST(HttpRequest.BodyPublishers.ofString(body))
                    .header("Content-Type", "application/json");
        } else {
            requestBuilder.GET();
        }

        HttpResponse<String> response = client.send(requestBuilder.build(),
                HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("API returned HTTP " + response.statusCode());
        }
        return response.body();
    }

    /**
     * Inline API test (not saved). Calls the API and returns status + a truncated sample response.
     */
    public ApiTestResult testApiInline(String url, String method, String headersJson, String body) {
        String m = method != null ? method.toUpperCase() : "GET";
        try {
            HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(10))
                    .followRedirects(HttpClient.Redirect.NORMAL)
                    .build();

            HttpRequest.Builder rb = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(20))
                    .header("Accept", "application/json");

            if (headersJson != null && !headersJson.isBlank()) {
                try {
                    JsonNode hn = objectMapper.readTree(headersJson);
                    Iterator<Map.Entry<String, JsonNode>> fields = hn.fields();
                    while (fields.hasNext()) {
                        Map.Entry<String, JsonNode> e = fields.next();
                        rb.header(e.getKey(), e.getValue().asText());
                    }
                } catch (Exception e) {
                    log.warn("[ApiTest] Could not parse headers JSON: {}", e.getMessage());
                }
            }

            if ("POST".equals(m)) {
                String reqBody = body != null ? body : "{}";
                rb.POST(HttpRequest.BodyPublishers.ofString(reqBody))
                        .header("Content-Type", "application/json");
            } else {
                rb.GET();
            }

            HttpResponse<String> response = client.send(rb.build(), HttpResponse.BodyHandlers.ofString());
            int statusCode = response.statusCode();
            String rawBody = response.body();

            // Raw sample (compact, for Raw tab)
            String rawSample = rawBody;
            if (rawSample != null && rawSample.length() > 2000) {
                rawSample = rawSample.substring(0, 2000) + "\n... (truncated)";
            }

            // Pretty-printed JSON (for JSON tab)
            String prettyJson = null;
            if (rawBody != null) {
                try {
                    Object parsed = objectMapper.readValue(rawBody, Object.class);
                    String full = objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(parsed);
                    prettyJson = full.length() > 5000 ? full.substring(0, 5000) + "\n... (truncated)" : full;
                } catch (Exception ignored) { /* not valid JSON */ }
            }

            if (statusCode < 200 || statusCode >= 300) {
                return new ApiTestResult(false, "API trả về HTTP " + statusCode, statusCode, rawSample, prettyJson);
            }
            return new ApiTestResult(true, "Kết nối thành công (HTTP " + statusCode + ")", statusCode, rawSample, prettyJson);
        } catch (Exception e) {
            return new ApiTestResult(false, e.getMessage(), 0, null, null);
        }
    }

    /**
     * Flattens a JSON response to a plain-text representation suitable for chunking.
     * If jsonPath is provided (dot-notation, e.g. "data.items"), extracts that sub-node first.
     */
    private String flattenJson(String json, String jsonPath) throws Exception {
        JsonNode root = objectMapper.readTree(json);

        if (jsonPath != null && !jsonPath.isBlank()) {
            for (String key : jsonPath.trim().split("\\.")) {
                if (root == null || root.isMissingNode()) break;
                root = root.path(key);
            }
        }

        return jsonNodeToText(root, 0).trim();
    }

    private String jsonNodeToText(JsonNode node, int depth) {
        if (node == null || node.isMissingNode() || node.isNull()) return "";
        StringBuilder sb = new StringBuilder();
        if (node.isArray()) {
            int i = 0;
            for (JsonNode item : node) {
                sb.append("--- [").append(++i).append("] ---\n");
                sb.append(jsonNodeToText(item, depth + 1)).append("\n");
            }
        } else if (node.isObject()) {
            node.fields().forEachRemaining(entry -> {
                sb.append(entry.getKey()).append(": ");
                JsonNode val = entry.getValue();
                if (val.isValueNode()) {
                    sb.append(val.asText()).append("\n");
                } else {
                    sb.append("\n").append(jsonNodeToText(val, depth + 1));
                }
            });
        } else {
            sb.append(node.asText()).append("\n");
        }
        return sb.toString();
    }
}