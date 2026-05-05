package com.omnichannel.domain.knowledge.controller;

import com.omnichannel.domain.knowledge.dto.ArticleDto;
import com.omnichannel.domain.knowledge.dto.CategoryDto;
import com.omnichannel.domain.knowledge.dto.CreateArticleRequest;
import com.omnichannel.domain.knowledge.entity.ArticleStatus;
import com.omnichannel.domain.knowledge.service.KnowledgeService;
import com.omnichannel.shared.dto.ApiResponse;
import com.omnichannel.shared.dto.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/knowledge")
@RequiredArgsConstructor
public class KnowledgeController {

    private final KnowledgeService knowledgeService;

    // ---- Articles ----

    @GetMapping("/articles")
    public ResponseEntity<ApiResponse<PageResponse<ArticleDto>>> getAllArticles(
            @RequestParam(required = false) ArticleStatus status,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(defaultValue = "true") boolean includeDescendants,
            Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                knowledgeService.getAllArticles(status, categoryId, includeDescendants, pageable)));
    }

    @GetMapping("/articles/{id}")
    public ResponseEntity<ApiResponse<ArticleDto>> getArticle(@PathVariable UUID id) {
        knowledgeService.incrementViewCount(id);
        return ResponseEntity.ok(ApiResponse.ok(knowledgeService.getArticleById(id)));
    }

    @GetMapping("/articles/search")
    public ResponseEntity<ApiResponse<PageResponse<ArticleDto>>> searchArticles(
            @RequestParam String q,
            @RequestParam(required = false) ArticleStatus status,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(defaultValue = "true") boolean includeDescendants,
            Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                knowledgeService.searchArticles(q, status, categoryId, includeDescendants, pageable)));
    }

    @PostMapping("/articles")
    public ResponseEntity<ApiResponse<ArticleDto>> createArticle(
            @Valid @RequestBody CreateArticleRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        String authorEmail = userDetails != null ? userDetails.getUsername() : null;
        return ResponseEntity.ok(ApiResponse.ok("Article created",
            knowledgeService.createArticle(request, authorEmail)));
    }

    @PutMapping("/articles/{id}")
    public ResponseEntity<ApiResponse<ArticleDto>> updateArticle(
            @PathVariable UUID id, @RequestBody CreateArticleRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Article updated", knowledgeService.updateArticle(id, request)));
    }

    @PutMapping("/articles/{id}/publish")
    public ResponseEntity<ApiResponse<ArticleDto>> publishArticle(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok("Article published", knowledgeService.publishArticle(id)));
    }

    @PutMapping("/articles/{id}/archive")
    public ResponseEntity<ApiResponse<ArticleDto>> archiveArticle(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok("Article archived", knowledgeService.archiveArticle(id)));
    }

    @DeleteMapping("/articles/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteArticle(@PathVariable UUID id) {
        knowledgeService.deleteArticle(id);
        return ResponseEntity.ok(ApiResponse.ok("Article deleted", null));
    }

    // ---- Categories ----

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<CategoryDto>>> getAllCategories() {
        return ResponseEntity.ok(ApiResponse.ok(knowledgeService.getAllCategories()));
    }

    @PostMapping("/categories")
    public ResponseEntity<ApiResponse<CategoryDto>> createCategory(@RequestBody CategoryDto request) {
        return ResponseEntity.ok(ApiResponse.ok("Category created", knowledgeService.createCategory(request)));
    }

    @DeleteMapping("/categories/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteCategory(@PathVariable UUID id) {
        knowledgeService.deleteCategory(id);
        return ResponseEntity.ok(ApiResponse.ok("Category deleted", null));
    }
}
