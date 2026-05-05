package com.omnichannel.domain.knowledge.service;

import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.auth.repository.UserRepository;
import com.omnichannel.domain.knowledge.dto.ArticleDto;
import com.omnichannel.domain.knowledge.dto.CategoryDto;
import com.omnichannel.domain.knowledge.dto.CreateArticleRequest;
import com.omnichannel.domain.knowledge.entity.ArticleStatus;
import com.omnichannel.domain.knowledge.entity.KnowledgeArticle;
import com.omnichannel.domain.knowledge.entity.KnowledgeCategory;
import com.omnichannel.domain.knowledge.repository.KnowledgeArticleRepository;
import com.omnichannel.domain.knowledge.repository.KnowledgeCategoryRepository;
import com.omnichannel.shared.dto.PageResponse;
import com.omnichannel.shared.exception.BusinessException;
import com.omnichannel.shared.exception.ResourceNotFoundException;
import com.omnichannel.shared.util.SlugUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class KnowledgeService {

    private final KnowledgeArticleRepository articleRepository;
    private final KnowledgeCategoryRepository categoryRepository;
    private final UserRepository userRepository;

    // ---- Articles ----

    @Transactional(readOnly = true)
    public PageResponse<ArticleDto> getAllArticles(ArticleStatus status, UUID categoryId,
                                                   boolean includeDescendants, Pageable pageable) {
        Page<ArticleDto> page;
        if (categoryId == null || !includeDescendants) {
            page = articleRepository.findAllByFilters(status, categoryId, pageable).map(this::mapArticleToDto);
        } else {
            List<UUID> categoryIds = getCategoryAndDescendantIds(categoryId);
            page = articleRepository.findAllByStatusAndCategoryIds(status, categoryIds, pageable)
                    .map(this::mapArticleToDto);
        }
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public ArticleDto getArticleById(UUID id) {
        KnowledgeArticle article = articleRepository.findById(id)
                .filter(a -> !a.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Article not found: " + id));
        return mapArticleToDto(article);
    }

    @Transactional(readOnly = true)
    public PageResponse<ArticleDto> searchArticles(String q, ArticleStatus status, UUID categoryId,
                                                   boolean includeDescendants, Pageable pageable) {
        Page<ArticleDto> page;
        if (categoryId == null || !includeDescendants) {
            page = articleRepository.searchByQuery(q, status, categoryId, pageable).map(this::mapArticleToDto);
        } else {
            List<UUID> categoryIds = getCategoryAndDescendantIds(categoryId);
            page = articleRepository.searchByQueryAndCategoryIds(q, status, categoryIds, pageable)
                    .map(this::mapArticleToDto);
        }
        return PageResponse.from(page);
    }

    @Transactional
    public ArticleDto createArticle(CreateArticleRequest request, String authorEmail) {
        String rawSlug = request.slug() != null && !request.slug().isBlank()
            ? request.slug()
            : request.title();
        String slug = generateUniqueArticleSlug(rawSlug, null);

        KnowledgeCategory category = null;
        if (request.categoryId() != null) {
            category = categoryRepository.findById(request.categoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + request.categoryId()));
        }

        User author = authorEmail != null ? userRepository.findByEmailAndDeletedFalse(authorEmail).orElse(null) : null;

        KnowledgeArticle article = KnowledgeArticle.builder()
                .title(request.title())
                .slug(slug)
                .content(request.content())
                .summary(request.summary())
                .category(category)
                .status(ArticleStatus.DRAFT)
                .tags(request.tags() != null ? request.tags() : List.of())
                .author(author)
                .build();

        article = articleRepository.save(article);
        log.info("Article created: {}", article.getId());
        return mapArticleToDto(article);
    }

    @Transactional
    public ArticleDto updateArticle(UUID id, CreateArticleRequest request) {
        KnowledgeArticle article = articleRepository.findById(id)
                .filter(a -> !a.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Article not found: " + id));

        if (request.title() != null) article.setTitle(request.title());
        if (request.content() != null) article.setContent(request.content());
        if (request.summary() != null) article.setSummary(request.summary());
        if (request.tags() != null) article.setTags(request.tags());
        if (request.slug() != null) {
            article.setSlug(generateUniqueArticleSlug(request.slug(), id));
        }
        if (request.categoryId() != null) {
            categoryRepository.findById(request.categoryId()).ifPresent(article::setCategory);
        }

        return mapArticleToDto(articleRepository.save(article));
    }

    @Transactional
    public ArticleDto publishArticle(UUID id) {
        KnowledgeArticle article = articleRepository.findById(id)
                .filter(a -> !a.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Article not found: " + id));

        if (article.getStatus() == ArticleStatus.ARCHIVED) {
            throw new BusinessException("Archived articles cannot be published directly");
        }
        article.setStatus(ArticleStatus.PUBLISHED);
        article.setPublishedAt(LocalDateTime.now());
        return mapArticleToDto(articleRepository.save(article));
    }

    @Transactional
    public ArticleDto archiveArticle(UUID id) {
        KnowledgeArticle article = articleRepository.findById(id)
                .filter(a -> !a.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Article not found: " + id));

        article.setStatus(ArticleStatus.ARCHIVED);
        return mapArticleToDto(articleRepository.save(article));
    }

    @Transactional
    public void deleteArticle(UUID id) {
        KnowledgeArticle article = articleRepository.findById(id)
                .filter(a -> !a.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Article not found: " + id));
        article.setDeleted(true);
        articleRepository.save(article);
    }

    @Transactional
    public ArticleDto incrementViewCount(UUID id) {
        KnowledgeArticle article = articleRepository.findById(id)
                .filter(a -> !a.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Article not found: " + id));
        article.setViewCount(article.getViewCount() + 1);
        return mapArticleToDto(articleRepository.save(article));
    }

    // ---- Categories ----

    @Transactional(readOnly = true)
    public List<CategoryDto> getAllCategories() {
        return categoryRepository.findAllByDeletedFalseOrderBySortOrderAsc()
                .stream().map(this::mapCategoryToDto).collect(Collectors.toList());
    }

    @Transactional
    public CategoryDto createCategory(CategoryDto request) {
        if (request.name() == null || request.name().isBlank()) {
            throw new BusinessException("Category name is required");
        }

        String slug = request.slug() != null && !request.slug().isBlank()
                ? request.slug()
                : SlugUtils.toSlug(request.name());

        UUID parentId = null;
        if (request.parentId() != null) {
            KnowledgeCategory parentCategory = categoryRepository.findById(request.parentId())
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Parent category not found: " + request.parentId()));
            parentId = parentCategory.getId();
        }

        KnowledgeCategory category = KnowledgeCategory.builder()
                .name(request.name())
                .slug(slug)
                .description(request.description())
            .parentId(parentId)
                .sortOrder(request.sortOrder())
                .build();

        return mapCategoryToDto(categoryRepository.save(category));
    }

    @Transactional
    public void deleteCategory(UUID id) {
        KnowledgeCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));
        category.setDeleted(true);
        categoryRepository.save(category);
    }

    private ArticleDto mapArticleToDto(KnowledgeArticle a) {
        return new ArticleDto(
                a.getId(), a.getTitle(), a.getSlug(), a.getContent(), a.getSummary(),
                a.getCategory() != null ? a.getCategory().getId() : null,
                a.getCategory() != null ? a.getCategory().getName() : null,
                a.getStatus(), a.getViewCount(), a.getTags(),
                a.getAuthor() != null ? a.getAuthor().getId() : null,
                a.getAuthor() != null ? a.getAuthor().getFullName() : null,
                a.getPublishedAt(), a.getCreatedAt(), a.getUpdatedAt()
        );
    }

    private CategoryDto mapCategoryToDto(KnowledgeCategory c) {
        return new CategoryDto(c.getId(), c.getName(), c.getSlug(), c.getDescription(),
                c.getParentId(), c.getSortOrder(), c.getCreatedAt(),
                articleRepository.countByCategoryIdAndDeletedFalse(c.getId()));
    }

    private List<UUID> getCategoryAndDescendantIds(UUID categoryId) {
        List<KnowledgeCategory> categories = categoryRepository.findAllByDeletedFalseOrderBySortOrderAsc();
        boolean rootExists = categories.stream().anyMatch(category -> category.getId().equals(categoryId));
        if (!rootExists) {
            throw new ResourceNotFoundException("Category not found: " + categoryId);
        }

        Set<UUID> ids = new LinkedHashSet<>();
        ids.add(categoryId);

        boolean added;
        do {
            added = false;
            for (KnowledgeCategory category : categories) {
                UUID parentId = category.getParentId();
                if (parentId != null && ids.contains(parentId) && ids.add(category.getId())) {
                    added = true;
                }
            }
        } while (added);

        return new ArrayList<>(ids);
    }

    private String generateUniqueArticleSlug(String source, UUID excludeArticleId) {
        String baseSlug = SlugUtils.toSlug(source);
        if (baseSlug.isBlank()) {
            baseSlug = "article";
        }

        String candidate = baseSlug;
        int counter = 1;

        while (true) {
            var existing = articleRepository.findBySlug(candidate);
            if (existing.isEmpty() || (excludeArticleId != null && existing.get().getId().equals(excludeArticleId))) {
                return candidate;
            }

            counter++;
            candidate = baseSlug + "-" + counter;
        }
    }
}
