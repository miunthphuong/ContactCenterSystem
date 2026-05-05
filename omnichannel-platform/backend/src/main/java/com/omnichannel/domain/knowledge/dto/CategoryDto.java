package com.omnichannel.domain.knowledge.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record CategoryDto(
        UUID id,
        String name,
        String slug,
        String description,
        UUID parentId,
        int sortOrder,
        LocalDateTime createdAt,
        long articleCount
) {}
