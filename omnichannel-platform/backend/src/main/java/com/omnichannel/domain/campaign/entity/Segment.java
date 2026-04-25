package com.omnichannel.domain.campaign.entity;

import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "segments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Segment extends BaseEntity {

    @Column(nullable = false, length = 200)
    private String name;

    @Column(columnDefinition = "text")
    private String description;

    @Column(columnDefinition = "jsonb")
    private String criteria;

    @Column(nullable = false)
    @Builder.Default
    private int customerCount = 0;

    @Column(nullable = false)
    @Builder.Default
    private boolean dynamic = false;

    @Column(length = 150)
    private String createdByEmail;
}
