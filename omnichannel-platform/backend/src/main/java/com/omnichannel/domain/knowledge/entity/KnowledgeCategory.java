package com.omnichannel.domain.knowledge.entity;

import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "knowledge_categories")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KnowledgeCategory extends BaseEntity {

    @Column(nullable = false, length = 150)
    private String name;

    @Column(unique = true, length = 200)
    private String slug;

    @Column(columnDefinition = "text")
    private String description;

    @Column(length = 16)
    private String icon;

    private UUID parentId;

    @Column(nullable = false)
    @Builder.Default
    private int sortOrder = 0;
}
