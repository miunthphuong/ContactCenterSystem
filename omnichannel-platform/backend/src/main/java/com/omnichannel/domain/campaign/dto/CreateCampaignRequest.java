package com.omnichannel.domain.campaign.dto;

import com.omnichannel.domain.campaign.entity.CampaignType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.UUID;

public record CreateCampaignRequest(
        @NotBlank(message = "Campaign name is required") String name,
        @NotNull(message = "Campaign type is required") CampaignType type,
        String subject,
        String content,
        String description,
        UUID segmentId,
        LocalDateTime scheduledAt
) {}
