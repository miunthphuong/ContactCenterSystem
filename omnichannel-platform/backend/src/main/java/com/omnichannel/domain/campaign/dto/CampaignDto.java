package com.omnichannel.domain.campaign.dto;

import com.omnichannel.domain.campaign.entity.CampaignStatus;
import com.omnichannel.domain.campaign.entity.CampaignType;

import java.time.LocalDateTime;
import java.util.UUID;

public record CampaignDto(
        UUID id,
        String name,
        CampaignType type,
        CampaignStatus status,
        String subject,
        String content,
        String description,
        UUID segmentId,
        LocalDateTime scheduledAt,
        LocalDateTime startedAt,
        LocalDateTime completedAt,
        int totalRecipients,
        int sentCount,
        int deliveredCount,
        int readCount,
        int clickCount,
        int failedCount,
        String createdByEmail,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
