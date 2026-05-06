package com.omnichannel.domain.campaign.entity;

import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "campaigns")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Campaign extends BaseEntity {

    @Column(nullable = false, length = 200)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private CampaignType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private CampaignStatus status = CampaignStatus.DRAFT;

    @Column(columnDefinition = "text")
    private String subject;

    @Column(columnDefinition = "text")
    private String content;

    @Column(columnDefinition = "text")
    private String description;

    private UUID segmentId;

    private LocalDateTime scheduledAt;

    private LocalDateTime startedAt;

    private LocalDateTime completedAt;

    @Column(nullable = false)
    @Builder.Default
    private int totalRecipients = 0;

    @Column(nullable = false)
    @Builder.Default
    private int sentCount = 0;

    @Column(nullable = false)
    @Builder.Default
    private int deliveredCount = 0;

    @Column(nullable = false)
    @Builder.Default
    private int readCount = 0;

    @Column(nullable = false)
    @Builder.Default
    private int clickCount = 0;

    @Column(nullable = false)
    @Builder.Default
    private int failedCount = 0;

    @Column(length = 150)
    private String createdByEmail;
}
