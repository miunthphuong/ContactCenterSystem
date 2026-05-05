package com.omnichannel.domain.knowledge.repository;

import com.omnichannel.domain.knowledge.entity.ArticleStatus;
import com.omnichannel.domain.knowledge.entity.KnowledgeArticle;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface KnowledgeArticleRepository extends JpaRepository<KnowledgeArticle, UUID> {

    Page<KnowledgeArticle> findAllByDeletedFalse(Pageable pageable);

    Page<KnowledgeArticle> findByStatusAndDeletedFalse(ArticleStatus status, Pageable pageable);

    Page<KnowledgeArticle> findByCategoryIdAndDeletedFalse(UUID categoryId, Pageable pageable);

    @Query("SELECT a FROM KnowledgeArticle a WHERE a.deleted = false " +
        "AND (:status IS NULL OR a.status = :status) " +
        "AND (:categoryId IS NULL OR a.category.id = :categoryId)")
    Page<KnowledgeArticle> findAllByFilters(@Param("status") ArticleStatus status,
                        @Param("categoryId") UUID categoryId,
                        Pageable pageable);

    @Query("SELECT a FROM KnowledgeArticle a WHERE a.deleted = false " +
            "AND (:status IS NULL OR a.status = :status) " +
            "AND a.category.id IN :categoryIds")
    Page<KnowledgeArticle> findAllByStatusAndCategoryIds(@Param("status") ArticleStatus status,
                                                         @Param("categoryIds") List<UUID> categoryIds,
                                                         Pageable pageable);

    Optional<KnowledgeArticle> findBySlug(String slug);

    Optional<KnowledgeArticle> findBySlugAndDeletedFalse(String slug);

    long countByCategoryIdAndDeletedFalse(UUID categoryId);

    @Query("SELECT a FROM KnowledgeArticle a WHERE a.deleted = false AND (" +
        "LOWER(a.title) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
        "LOWER(a.content) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
        "LOWER(a.summary) LIKE LOWER(CONCAT('%', :q, '%'))) " +
        "AND (:status IS NULL OR a.status = :status) " +
        "AND (:categoryId IS NULL OR a.category.id = :categoryId)")
    Page<KnowledgeArticle> searchByQuery(@Param("q") String q,
                     @Param("status") ArticleStatus status,
                     @Param("categoryId") UUID categoryId,
                     Pageable pageable);

    @Query("SELECT a FROM KnowledgeArticle a WHERE a.deleted = false AND (" +
            "LOWER(a.title) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
            "LOWER(a.content) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
            "LOWER(a.summary) LIKE LOWER(CONCAT('%', :q, '%'))) " +
            "AND (:status IS NULL OR a.status = :status) " +
            "AND a.category.id IN :categoryIds")
    Page<KnowledgeArticle> searchByQueryAndCategoryIds(@Param("q") String q,
                                                       @Param("status") ArticleStatus status,
                                                       @Param("categoryIds") List<UUID> categoryIds,
                                                       Pageable pageable);

    List<KnowledgeArticle> findByStatusAndDeletedFalseOrderByViewCountDesc(ArticleStatus status, Pageable pageable);
}
