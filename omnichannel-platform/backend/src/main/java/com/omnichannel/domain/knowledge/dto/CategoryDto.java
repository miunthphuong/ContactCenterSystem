package com.omnichannel.domain.knowledge.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record CategoryDto(
        UUID id,
        String name,
        String slug,
        String description,
        String icon,
        UUID parentId,
        int sortOrder,
        LocalDateTime createdAt,
        Integer articleCount
) {}
