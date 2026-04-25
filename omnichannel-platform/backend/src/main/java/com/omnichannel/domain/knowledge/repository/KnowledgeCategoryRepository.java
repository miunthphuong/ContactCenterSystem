package com.omnichannel.domain.knowledge.repository;

import com.omnichannel.domain.knowledge.entity.KnowledgeCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface KnowledgeCategoryRepository extends JpaRepository<KnowledgeCategory, UUID> {

    List<KnowledgeCategory> findAllByDeletedFalseOrderBySortOrderAsc();

    List<KnowledgeCategory> findByParentIdAndDeletedFalse(UUID parentId);

    Optional<KnowledgeCategory> findBySlugAndDeletedFalse(String slug);

    boolean existsBySlug(String slug);
}
