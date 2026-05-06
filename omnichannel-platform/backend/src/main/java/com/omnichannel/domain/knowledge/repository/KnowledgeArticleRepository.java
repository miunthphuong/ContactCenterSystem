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

    List<KnowledgeArticle> findAllByDeletedFalse();

    Page<KnowledgeArticle> findByStatusAndDeletedFalse(ArticleStatus status, Pageable pageable);

    Page<KnowledgeArticle> findByCategoryIdAndDeletedFalse(UUID categoryId, Pageable pageable);

    Page<KnowledgeArticle> findByCategoryIdInAndDeletedFalse(List<UUID> categoryIds, Pageable pageable);

    Page<KnowledgeArticle> findByCategoryIdInAndStatusAndDeletedFalse(List<UUID> categoryIds, ArticleStatus status, Pageable pageable);

    long countByCategoryIdInAndDeletedFalse(List<UUID> categoryIds);

    Optional<KnowledgeArticle> findBySlugAndDeletedFalse(String slug);

    @Query(value = "SELECT a.* FROM knowledge_article a WHERE a.deleted = false AND (" +
            "unaccent(lower(a.title)) LIKE unaccent(lower(CONCAT('%', :q, '%'))) OR " +
            "unaccent(lower(a.content)) LIKE unaccent(lower(CONCAT('%', :q, '%'))) OR " +
            "unaccent(lower(a.summary)) LIKE unaccent(lower(CONCAT('%', :q, '%'))))",
            nativeQuery = true)
    Page<KnowledgeArticle> searchByQuery(@Param("q") String q, Pageable pageable);

    List<KnowledgeArticle> findByStatusAndDeletedFalseOrderByViewCountDesc(ArticleStatus status, Pageable pageable);
}
