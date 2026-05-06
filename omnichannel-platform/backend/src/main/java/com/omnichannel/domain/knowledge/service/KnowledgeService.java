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
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Queue;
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
    public PageResponse<ArticleDto> getAllArticles(
            Pageable pageable,
            ArticleStatus status,
            UUID categoryId,
            boolean includeDescendants
    ) {
        Page<KnowledgeArticle> page;

        if (categoryId != null) {
            List<UUID> categoryIds = resolveCategoryIds(categoryId, includeDescendants);
            if (status != null) {
                page = articleRepository.findByCategoryIdInAndStatusAndDeletedFalse(categoryIds, status, pageable);
            } else {
                page = articleRepository.findByCategoryIdInAndDeletedFalse(categoryIds, pageable);
            }
        } else if (status != null) {
            page = articleRepository.findByStatusAndDeletedFalse(status, pageable);
        } else {
            page = articleRepository.findAllByDeletedFalse(pageable);
        }

        Page<ArticleDto> dtoPage = page.map(this::mapArticleToDto);
        return PageResponse.from(dtoPage);
    }

    private List<UUID> resolveCategoryIds(UUID categoryId, boolean includeDescendants) {
        if (!includeDescendants) {
            return List.of(categoryId);
        }

        List<KnowledgeCategory> categories = categoryRepository.findAllByDeletedFalseOrderBySortOrderAsc();
        Set<UUID> categoryIds = new HashSet<>();
        Queue<UUID> queue = new ArrayDeque<>();
        queue.add(categoryId);

        while (!queue.isEmpty()) {
            UUID current = queue.poll();
            if (!categoryIds.add(current)) {
                continue;
            }

            for (KnowledgeCategory category : categories) {
                if (current.equals(category.getParentId())) {
                    queue.add(category.getId());
                }
            }
        }

        return categoryIds.stream().toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<ArticleDto> getAllArticles(Pageable pageable) {
        Page<ArticleDto> page = articleRepository.findAllByDeletedFalse(pageable).map(this::mapArticleToDto);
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
    public PageResponse<ArticleDto> searchArticles(String q, Pageable pageable) {
        Page<ArticleDto> page = articleRepository.searchByQuery(q, pageable).map(this::mapArticleToDto);
        return PageResponse.from(page);
    }

    @Transactional
    public ArticleDto createArticle(CreateArticleRequest request, String authorEmail) {
        String slug = request.slug() != null && !request.slug().isBlank()
                ? request.slug()
                : SlugUtils.toSlug(request.title());

        KnowledgeCategory category = null;
        if (request.categoryId() != null) {
            category = categoryRepository.findById(request.categoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + request.categoryId()));
        }

        User author = userRepository.findByEmailAndDeletedFalse(authorEmail).orElse(null);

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
        if (request.slug() != null) article.setSlug(request.slug());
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
        List<KnowledgeCategory> categories = categoryRepository.findAllByDeletedFalseOrderBySortOrderAsc();
        Map<UUID, KnowledgeCategory> categoryById = categories.stream()
                .collect(Collectors.toMap(KnowledgeCategory::getId, category -> category));

        Map<UUID, Integer> directCounts = new HashMap<>();
        articleRepository.findAllByDeletedFalse().forEach(article -> {
            KnowledgeCategory category = article.getCategory();
            if (category != null) {
                directCounts.merge(category.getId(), 1, Integer::sum);
            }
        });

        Map<UUID, Integer> totalCounts = new HashMap<>(directCounts);
        for (KnowledgeCategory category : categories) {
            int ownCount = directCounts.getOrDefault(category.getId(), 0);
            if (ownCount == 0) {
                continue;
            }

            UUID parentId = category.getParentId();
            Set<UUID> visited = new HashSet<>();
            while (parentId != null && visited.add(parentId)) {
                totalCounts.merge(parentId, ownCount, Integer::sum);
                KnowledgeCategory parent = categoryById.get(parentId);
                parentId = parent != null ? parent.getParentId() : null;
            }
        }

        return categories.stream()
                .map(category -> mapCategoryToDto(category, totalCounts.getOrDefault(category.getId(), 0)))
                .collect(Collectors.toList());
    }

    @Transactional
    public CategoryDto createCategory(CategoryDto request) {
        String slug = request.slug() != null && !request.slug().isBlank()
                ? request.slug()
                : SlugUtils.toSlug(request.name());

        KnowledgeCategory category = KnowledgeCategory.builder()
                .name(request.name())
                .slug(slug)
                .description(request.description())
            .icon(request.icon())
                .parentId(request.parentId())
                .sortOrder(request.sortOrder())
                .build();

        return mapCategoryToDto(categoryRepository.save(category), 0);
    }

    @Transactional
    public void deleteCategory(UUID id) {
        KnowledgeCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));

        List<KnowledgeCategory> allCategories = categoryRepository.findAllByDeletedFalseOrderBySortOrderAsc();
        Map<UUID, List<KnowledgeCategory>> childrenMap = new HashMap<>();
        for (KnowledgeCategory item : allCategories) {
            UUID parentId = item.getParentId();
            if (parentId != null) {
                childrenMap.computeIfAbsent(parentId, key -> new java.util.ArrayList<>()).add(item);
            }
        }

        Set<UUID> subtreeIds = new HashSet<>();
        Queue<UUID> queue = new ArrayDeque<>();
        queue.add(id);
        while (!queue.isEmpty()) {
            UUID currentId = queue.poll();
            if (!subtreeIds.add(currentId)) {
                continue;
            }
            for (KnowledgeCategory child : childrenMap.getOrDefault(currentId, List.of())) {
                queue.add(child.getId());
            }
        }

        long articleCount = articleRepository.countByCategoryIdInAndDeletedFalse(subtreeIds.stream().toList());
        if (articleCount > 0) {
            throw new BusinessException("Cannot delete category that contains articles");
        }

        List<KnowledgeCategory> directChildren = categoryRepository.findByParentIdAndDeletedFalse(id);
        for (KnowledgeCategory child : directChildren) {
            child.setParentId(category.getParentId());
        }
        categoryRepository.saveAll(directChildren);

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

    private CategoryDto mapCategoryToDto(KnowledgeCategory c, Integer articleCount) {
        return new CategoryDto(c.getId(), c.getName(), c.getSlug(), c.getDescription(), c.getIcon(),
                c.getParentId(), c.getSortOrder(), c.getCreatedAt(), articleCount);
    }
}
