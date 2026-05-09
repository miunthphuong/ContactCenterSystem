package com.omnichannel.domain.chatbot.controller;

import com.omnichannel.domain.chatbot.dto.BotDataSourceDto;
import com.omnichannel.domain.chatbot.dto.CrawlSiteRequest;
import com.omnichannel.domain.chatbot.dto.CreateDataSourceRequest;
import com.omnichannel.domain.chatbot.dto.UpdateDataSourceRequest;
import com.omnichannel.domain.chatbot.service.DataSourceService;
import com.omnichannel.shared.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/chatbot/data-sources")
@RequiredArgsConstructor
public class DataSourceController {

    private final DataSourceService service;

    @GetMapping
    public ResponseEntity<ApiResponse<List<BotDataSourceDto>>> list() {
        return ResponseEntity.ok(ApiResponse.ok(service.findAll()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BotDataSourceDto>> get(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(service.findById(id)));
    }

    @PostMapping
    @PreAuthorize("@authorizationService.can(authentication, 'CHATBOT_DATA', 'CREATE')")
    public ResponseEntity<ApiResponse<BotDataSourceDto>> create(
            @Valid @RequestBody CreateDataSourceRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Data source created", service.create(req)));
    }

    @PostMapping("/crawl-site")
    @PreAuthorize("@authorizationService.can(authentication, 'CHATBOT_DATA', 'CREATE')")
    public ResponseEntity<ApiResponse<BotDataSourceDto>> crawlSite(@Valid @RequestBody CrawlSiteRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Site crawl started", service.createSiteCrawler(req)));
    }

    @PostMapping("/upload")
    @PreAuthorize("@authorizationService.can(authentication, 'CHATBOT_DATA', 'CREATE')")
    public ResponseEntity<ApiResponse<BotDataSourceDto>> uploadFile(
            @RequestParam("name") String name,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(ApiResponse.ok("File source created", service.createFromFile(name, file)));
    }

    @PostMapping("/api-json")
    @PreAuthorize("@authorizationService.can(authentication, 'CHATBOT_DATA', 'CREATE')")
    public ResponseEntity<ApiResponse<BotDataSourceDto>> createApiJson(
            @Valid @RequestBody CreateDataSourceRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("API JSON source created", service.create(req)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@authorizationService.can(authentication, 'CHATBOT_DATA', 'DELETE')")
    public ResponseEntity<ApiResponse<String>> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Deleted"));
    }

    @PostMapping("/{id}/recrawl")
    @PreAuthorize("@authorizationService.can(authentication, 'CHATBOT_DATA', 'UPDATE')")
    public ResponseEntity<ApiResponse<BotDataSourceDto>> recrawl(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok("Recrawl started", service.recrawl(id)));
    }

    @PutMapping("/{id}/active")
    @PreAuthorize("@authorizationService.can(authentication, 'CHATBOT_DATA', 'UPDATE')")
    public ResponseEntity<ApiResponse<BotDataSourceDto>> toggleActive(
            @PathVariable UUID id,
            @RequestParam(required = false) Boolean isActive) {
        return ResponseEntity.ok(ApiResponse.ok("Status updated", service.toggleActive(id, isActive)));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("@authorizationService.can(authentication, 'CHATBOT_DATA', 'UPDATE')")
    public ResponseEntity<ApiResponse<BotDataSourceDto>> update(
            @PathVariable UUID id,
            @RequestBody UpdateDataSourceRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Updated", service.update(id, req)));
    }
}
