package com.omnichannel.domain.chatbot.service;

import com.omnichannel.domain.chatbot.dto.ApiTestResult;
import com.omnichannel.domain.chatbot.dto.BotDataSourceDto;
import com.omnichannel.domain.chatbot.dto.CrawlSiteRequest;
import com.omnichannel.domain.chatbot.dto.CreateDataSourceRequest;
import com.omnichannel.domain.chatbot.dto.RemoteConnectionTestResult;
import com.omnichannel.domain.chatbot.dto.UpdateDataSourceRequest;
import com.omnichannel.domain.chatbot.entity.*;
import com.omnichannel.domain.chatbot.repository.BotDataChunkRepository;
import com.omnichannel.domain.chatbot.repository.BotDataSourceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.hssf.usermodel.HSSFWorkbook;
import org.apache.poi.hslf.usermodel.HSLFSlide;
import org.apache.poi.hslf.usermodel.HSLFSlideShow;
import org.apache.poi.hslf.usermodel.HSLFTextShape;
import org.apache.poi.sl.usermodel.Shape;
import org.apache.poi.sl.usermodel.TextShape;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xslf.usermodel.XMLSlideShow;
import org.apache.poi.xslf.usermodel.XSLFShape;
import org.apache.poi.xslf.usermodel.XSLFSlide;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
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
    private final RemoteFileReader         remoteFileReader;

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
                .remoteProtocol(req.remoteProtocol())
                .remoteHost(req.remoteHost())
                .remotePort(req.remotePort())
                .remoteUser(req.remoteUser())
                .remotePassword(req.remotePassword())
                .remotePath(req.remotePath())
                .build();
        source = sourceRepo.save(source);

        // Delegate to separate bean so @Async proxy is used (avoids self-invocation)
        if (req.type() == BotDataSourceType.TEXT && req.textContent() != null) {
            asyncProcessor.processTextAsync(source.getId(), stripHtml(req.textContent()), req.name());
        } else if (req.type() == BotDataSourceType.URL && req.sourceUrl() != null) {
            asyncProcessor.crawlUrlAsync(source.getId(), req.sourceUrl());
        } else if (req.type() == BotDataSourceType.API_JSON && req.apiUrl() != null) {
            asyncProcessor.fetchApiJsonAsync(source.getId());
        } else if (req.type() == BotDataSourceType.REMOTE_FILE && req.remoteHost() != null) {
            asyncProcessor.fetchRemoteFilesAsync(source.getId());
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
        } else if (source.getType() == BotDataSourceType.REMOTE_FILE && source.getRemoteHost() != null) {
            asyncProcessor.fetchRemoteFilesAsync(id);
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
        // Update REMOTE_FILE config fields
        if (source.getType() == BotDataSourceType.REMOTE_FILE) {
            boolean changed = false;
            if (req.remoteProtocol() != null) { source.setRemoteProtocol(req.remoteProtocol()); changed = true; }
            if (req.remoteHost() != null) { source.setRemoteHost(req.remoteHost()); changed = true; }
            if (req.remotePort() != null) { source.setRemotePort(req.remotePort()); changed = true; }
            if (req.remoteUser() != null) { source.setRemoteUser(req.remoteUser()); }
            if (req.remotePassword() != null && !req.remotePassword().isBlank()) { source.setRemotePassword(req.remotePassword()); }
            if (req.remotePath() != null) { source.setRemotePath(req.remotePath()); changed = true; }
            sourceRepo.save(source);
            if (changed) {
                chunkRepo.deleteByDataSourceId(id);
                source.setStatus(BotDataSourceStatus.PENDING);
                source.setChunkCount(0);
                source.setErrorMsg(null);
                source.setRemoteConnectionStatus("UNKNOWN");
                sourceRepo.save(source);
                asyncProcessor.fetchRemoteFilesAsync(source.getId());
            }
            return toDto(source);
        }
        sourceRepo.save(source);
        return toDto(source);
    }

    // ── API JSON connection test ──────────────────────────────────────────────

    /**
     * Tests an API JSON connection using inline config (not yet saved to DB).
     */
    public ApiTestResult testApiConnectionInline(String url, String method, String headersJson, String body) {
        return asyncProcessor.testApiInline(url, method, headersJson, body);
    }

    // ── Remote connection test ────────────────────────────────────────────────

    /**
     * Tests connection using inline config (used by Create form before saving).
     */
    public RemoteConnectionTestResult testRemoteConnectionInline(
            String protocol, String host, Integer port, String user, String password, String path) {
        int p = port != null ? port : ("FTP".equalsIgnoreCase(protocol) || "FTPS".equalsIgnoreCase(protocol) ? 21 : 22);
        RemoteFileReader.RemoteFiles result = remoteFileReader.test(protocol, host, p, user, password, path);
        List<String> fileNames = result.files().stream().map(RemoteFileReader.RemoteFile::name).toList();
        return new RemoteConnectionTestResult(result.success(),
                result.errorMessage() != null ? result.errorMessage() : "Kết nối thành công",
                fileNames.size(), fileNames);
    }

    /**
     * Tests connection for an existing saved data source, and updates its connection status in DB.
     */
    public RemoteConnectionTestResult testRemoteConnection(UUID id) {
        BotDataSource source = sourceRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Data source not found: " + id));
        if (source.getType() != BotDataSourceType.REMOTE_FILE) {
            throw new IllegalArgumentException("Source is not REMOTE_FILE type");
        }
        int port = source.getRemotePort() != null ? source.getRemotePort()
                : ("FTP".equalsIgnoreCase(source.getRemoteProtocol()) || "FTPS".equalsIgnoreCase(source.getRemoteProtocol()) ? 21 : 22);
        RemoteFileReader.RemoteFiles result = remoteFileReader.test(
                source.getRemoteProtocol(), source.getRemoteHost(), port,
                source.getRemoteUser(), source.getRemotePassword(), source.getRemotePath());

        source.setRemoteConnectionStatus(result.success() ? "SUCCESS" : "FAILED");
        source.setRemoteConnectionTestedAt(LocalDateTime.now());
        sourceRepo.save(source);

        List<String> fileNames = result.files().stream().map(RemoteFileReader.RemoteFile::name).toList();
        return new RemoteConnectionTestResult(result.success(),
                result.errorMessage() != null ? result.errorMessage() : "Kết nối thành công",
                fileNames.size(), fileNames);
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
                s.getApiUrl(), s.getApiMethod(), s.getApiHeaders(), s.getApiBody(), s.getApiJsonPath(),
                s.getRemoteProtocol(), s.getRemoteHost(), s.getRemotePort(), s.getRemoteUser(),
                s.getRemotePath(), s.getRemoteConnectionStatus(), s.getRemoteConnectionTestedAt()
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
            if (lower.endsWith(".txt") || lower.endsWith(".md") || lower.endsWith(".csv") || lower.endsWith(".json")) {
                return new String(file.getBytes(), StandardCharsets.UTF_8);
            }
            if (lower.endsWith(".xlsx")) {
                return extractXlsx(file.getInputStream());
            }
            if (lower.endsWith(".xls")) {
                return extractXls(file.getInputStream());
            }
            if (lower.endsWith(".pptx")) {
                return extractPptx(file.getInputStream());
            }
            if (lower.endsWith(".ppt")) {
                return extractPpt(file.getInputStream());
            }
        } catch (Exception e) {
            throw new IllegalArgumentException("Failed to read file: " + e.getMessage());
        }
        throw new IllegalArgumentException("Unsupported file type. Supported: PDF, DOCX, XLSX, XLS, PPTX, PPT, TXT, MD, CSV, JSON");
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

    private String extractXlsx(InputStream in) throws Exception {
        try (Workbook wb = new XSSFWorkbook(in)) {
            return workbookToText(wb);
        }
    }

    private String extractXls(InputStream in) throws Exception {
        try (Workbook wb = new HSSFWorkbook(in)) {
            return workbookToText(wb);
        }
    }

    private String workbookToText(Workbook wb) {
        StringBuilder sb = new StringBuilder();
        for (int si = 0; si < wb.getNumberOfSheets(); si++) {
            Sheet sheet = wb.getSheetAt(si);
            sb.append("=== Sheet: ").append(sheet.getSheetName()).append(" ===\n");
            for (Row row : sheet) {
                StringBuilder rowSb = new StringBuilder();
                for (Cell cell : row) {
                    if (rowSb.length() > 0) rowSb.append("\t");
                    if (cell.getCellType() == CellType.NUMERIC) {
                        rowSb.append(cell.getNumericCellValue());
                    } else if (cell.getCellType() == CellType.BOOLEAN) {
                        rowSb.append(cell.getBooleanCellValue());
                    } else if (cell.getCellType() == CellType.FORMULA) {
                        try { rowSb.append(cell.getStringCellValue()); }
                        catch (Exception e) { rowSb.append(cell.getNumericCellValue()); }
                    } else {
                        rowSb.append(cell.toString());
                    }
                }
                String rowText = rowSb.toString().trim();
                if (!rowText.isEmpty()) sb.append(rowText).append("\n");
            }
        }
        return sb.toString();
    }

    private String extractPptx(InputStream in) throws Exception {
        try (XMLSlideShow ppt = new XMLSlideShow(in)) {
            StringBuilder sb = new StringBuilder();
            int i = 1;
            for (XSLFSlide slide : ppt.getSlides()) {
                sb.append("--- Slide ").append(i++).append(" ---\n");
                for (XSLFShape shape : slide.getShapes()) {
                    if (shape instanceof TextShape<?, ?> ts) {
                        String t = ts.getText();
                        if (t != null && !t.isBlank()) sb.append(t).append("\n");
                    }
                }
            }
            return sb.toString();
        }
    }

    private String extractPpt(InputStream in) throws Exception {
        try (HSLFSlideShow ppt = new HSLFSlideShow(in)) {
            StringBuilder sb = new StringBuilder();
            int i = 1;
            for (HSLFSlide slide : ppt.getSlides()) {
                sb.append("--- Slide ").append(i++).append(" ---\n");
                for (Shape<?, ?> shape : slide.getShapes()) {
                    if (shape instanceof HSLFTextShape ts) {
                        String t = ts.getText();
                        if (t != null && !t.isBlank()) sb.append(t).append("\n");
                    }
                }
            }
            return sb.toString();
        }
    }
}
