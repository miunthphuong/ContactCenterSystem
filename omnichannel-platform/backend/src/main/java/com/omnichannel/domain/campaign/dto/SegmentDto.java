package com.omnichannel.domain.campaign.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record SegmentDto(
        UUID id,
        String name,
        String description,
        String criteria,
        int customerCount,
        boolean dynamic,
        String createdByEmail,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
