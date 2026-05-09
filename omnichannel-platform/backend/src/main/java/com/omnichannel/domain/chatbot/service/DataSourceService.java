package com.omnichannel.domain.chatbot.service;

import com.omnichannel.domain.chatbot.dto.BotDataSourceDto;
import com.omnichannel.domain.chatbot.dto.CrawlSiteRequest;
import com.omnichannel.domain.chatbot.dto.CreateDataSourceRequest;
import com.omnichannel.domain.chatbot.dto.UpdateDataSourceRequest;
import com.omnichannel.domain.chatbot.entity.*;
import com.omnichannel.domain.chatbot.repository.BotDataChunkRepository;
import com.omnichannel.domain.chatbot.repository.BotDataSourceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class DataSourceService {

    private final BotDataSourceRepository  sourceRepo;
    private final BotDataChunkRepository   chunkRepo;
    private final DataSourceAsyncProcessor asyncProcessor;

    // ── CRUD ────────────────────────────────────────────────────────────────

    /** Returns ALL sources (active and inactive) so admin can manage them. */
    public List<BotDataSourceDto> findAll() {
        return sourceRepo.findAll().stream()
                .sorted(java.util.Comparator.comparing(
                        BotDataSource::getCreatedAt,
                        java.util.Comparator.nullsLast(java.util.Comparator.reverseOrder())))
                .map(this::toDto).toList();
    }

    public BotDataSourceDto findById(UUID id) {
        return toDto(sourceRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Data source not found: " + id)));
    }

    public BotDataSourceDto create(CreateDataSourceRequest req) {
        String currentUser = getCurrentUserEmail();
        String originalContent = (req.type() == BotDataSourceType.TEXT && req.textContent() != null)
                ? req.textContent() : null;
        BotDataSource source = BotDataSource.builder()
                .name(req.name())
                .type(req.type())
                .sourceUrl(req.sourceUrl())
                .status(BotDataSourceStatus.PENDING)
                .uploadedBy(currentUser)
                .uploadedAt(LocalDateTime.now())
                .isActive(true)
                .originalContent(originalContent)
                .apiUrl(req.apiUrl())
                .apiMethod(req.apiMethod())
                .apiHeaders(req.apiHeaders())
                .apiBody(req.apiBody())
                .apiJsonPath(req.apiJsonPath())
                .build();
        source = sourceRepo.save(source);

        // Delegate to separate bean so @Async proxy is used (avoids self-invocation)
        if (req.type() == BotDataSourceType.TEXT && req.textContent() != null) {
            asyncProcessor.processTextAsync(source.getId(), stripHtml(req.textContent()), req.name());
        } else if (req.type() == BotDataSourceType.URL && req.sourceUrl() != null) {
            asyncProcessor.crawlUrlAsync(source.getId(), req.sourceUrl());
        } else if (req.type() == BotDataSourceType.API_JSON && req.apiUrl() != null) {
            asyncProcessor.fetchApiJsonAsync(source.getId());
        }
        return toDto(source);
    }

    public BotDataSourceDto createSiteCrawler(CrawlSiteRequest req) {
        int maxPages = req.maxPages() != null ? req.maxPages() : 10;
        String currentUser = getCurrentUserEmail();
        BotDataSource source = BotDataSource.builder()
                .name(req.name())
                .type(BotDataSourceType.URL)
                .sourceUrl(req.rootUrl())
                .status(BotDataSourceStatus.PENDING)
                .uploadedBy(currentUser)
                .uploadedAt(LocalDateTime.now())
                .isActive(true)
                .build();
        source = sourceRepo.save(source);

        asyncProcessor.crawlSiteAsync(source.getId(), req.rootUrl(), maxPages);
        return toDto(source);
    }

    public BotDataSourceDto createFromFile(String name, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }
        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "uploaded-file";
        String extracted = extractTextFromFile(file, filename);
        if (extracted.isBlank()) {
            throw new IllegalArgumentException("Cannot extract text from file");
        }

        String currentUser = getCurrentUserEmail();
        BotDataSource source = BotDataSource.builder()
                .name(name)
                .type(BotDataSourceType.FILE)
                .sourceUrl(filename)
                .status(BotDataSourceStatus.PENDING)
                .uploadedBy(currentUser)
                .uploadedAt(LocalDateTime.now())
                .isActive(true)
                .build();
        source = sourceRepo.save(source);

        asyncProcessor.processTextAsync(source.getId(), extracted, filename);
        return toDto(source);
    }

    @Transactional
    public void delete(UUID id) {
        chunkRepo.deleteByDataSourceId(id);
        sourceRepo.deleteById(id);
    }

    public BotDataSourceDto recrawl(UUID id) {
        BotDataSource source = sourceRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Data source not found: " + id));
        chunkRepo.deleteByDataSourceId(id);
        source.setStatus(BotDataSourceStatus.PENDING);
        source.setChunkCount(0);
        source.setErrorMsg(null);
        sourceRepo.save(source);

        if (source.getType() == BotDataSourceType.URL && source.getSourceUrl() != null) {
            asyncProcessor.crawlUrlAsync(id, source.getSourceUrl());
        } else if (source.getType() == BotDataSourceType.API_JSON && source.getApiUrl() != null) {
            asyncProcessor.fetchApiJsonAsync(id);
        }
        return toDto(source);
    }

    public BotDataSourceDto toggleActive(UUID id, Boolean isActive) {
        BotDataSource source = sourceRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Data source not found: " + id));
        source.setIsActive(isActive != null ? isActive : !Boolean.TRUE.equals(source.getIsActive()));
        sourceRepo.save(source);
        return toDto(source);
    }

    @Transactional
    public BotDataSourceDto update(UUID id, UpdateDataSourceRequest req) {
        BotDataSource source = sourceRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Data source not found: " + id));
        if (req.name() != null && !req.name().isBlank()) {
            source.setName(req.name());
        }
        if (req.textContent() != null && !req.textContent().isBlank()) {
            source.setOriginalContent(req.textContent());
            chunkRepo.deleteByDataSourceId(id);
            source.setStatus(BotDataSourceStatus.PENDING);
            source.setChunkCount(0);
            source.setErrorMsg(null);
            sourceRepo.save(source);
            asyncProcessor.processTextAsync(source.getId(), stripHtml(req.textContent()), source.getName());
            return toDto(source);
        }
        // Update API_JSON config fields
        if (source.getType() == BotDataSourceType.API_JSON) {
            boolean apiConfigChanged = false;
            if (req.apiUrl() != null) { source.setApiUrl(req.apiUrl()); apiConfigChanged = true; }
            if (req.apiMethod() != null) { source.setApiMethod(req.apiMethod()); apiConfigChanged = true; }
            if (req.apiHeaders() != null) { source.setApiHeaders(req.apiHeaders()); }
            if (req.apiBody() != null) { source.setApiBody(req.apiBody()); }
            if (req.apiJsonPath() != null) { source.setApiJsonPath(req.apiJsonPath()); apiConfigChanged = true; }
            sourceRepo.save(source);
            if (apiConfigChanged) {
                chunkRepo.deleteByDataSourceId(id);
                source.setStatus(BotDataSourceStatus.PENDING);
                source.setChunkCount(0);
                source.setErrorMsg(null);
                sourceRepo.save(source);
                asyncProcessor.fetchApiJsonAsync(source.getId());
            }
            return toDto(source);
        }
        sourceRepo.save(source);
        return toDto(source);
    }

    // ── RAG search ───────────────────────────────────────────────────────────

    public List<BotDataChunk> findRelevantChunks(String query, int maxChunks) {
        if (query == null || query.isBlank()) return List.of();
        List<BotDataChunk> chunks = chunkRepo.searchRelevantChunks(query, maxChunks);
        if (chunks.isEmpty()) {
            String keyword = query.trim().split("\\s+")[0];
            chunks = chunkRepo.searchByKeyword(keyword, maxChunks);
        }
        return chunks;
    }

    // ── Mapper ───────────────────────────────────────────────────────────────

    private BotDataSourceDto toDto(BotDataSource s) {
        return new BotDataSourceDto(
                s.getId(), s.getName(), s.getType(), s.getSourceUrl(),
                s.getStatus(), s.getChunkCount(), s.getErrorMsg(),
                s.getOriginalContent(),
                s.getUploadedBy(), s.getUploadedAt(), s.getIsActive(),
                s.getCreatedAt(), s.getUpdatedAt(),
                s.getApiUrl(), s.getApiMethod(), s.getApiHeaders(), s.getApiBody(), s.getApiJsonPath()
        );
    }

    private String getCurrentUserEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated()) {
            return auth.getName();
        }
        return "system";
    }

    /** Strips HTML tags from content (for AI processing, removes Quill HTML markup). */
    private String stripHtml(String html) {
        if (html == null) return "";
        return html
                .replaceAll("<[^>]*>", " ")
                .replace("&nbsp;", " ")
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", "\"")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private String extractTextFromFile(MultipartFile file, String filename) {
        String lower = filename.toLowerCase();
        try {
            if (lower.endsWith(".pdf")) {
                return extractPdf(file.getInputStream());
            }
            if (lower.endsWith(".docx")) {
                return extractDocx(file.getInputStream());
            }
            if (lower.endsWith(".txt") || lower.endsWith(".md") || lower.endsWith(".csv")) {
                return new String(file.getBytes(), StandardCharsets.UTF_8);
            }
        } catch (Exception e) {
            throw new IllegalArgumentException("Failed to read file: " + e.getMessage());
        }
        throw new IllegalArgumentException("Unsupported file type. Supported: PDF, DOCX, TXT, MD, CSV");
    }

    private String extractPdf(InputStream in) throws Exception {
        try (PDDocument doc = PDDocument.load(in)) {
            return new PDFTextStripper().getText(doc);
        }
    }

    private String extractDocx(InputStream in) throws Exception {
        try (XWPFDocument doc = new XWPFDocument(in)) {
            StringBuilder sb = new StringBuilder();
            doc.getParagraphs().forEach(p -> sb.append(p.getText()).append("\n"));
            return sb.toString();
        }
    }
}
