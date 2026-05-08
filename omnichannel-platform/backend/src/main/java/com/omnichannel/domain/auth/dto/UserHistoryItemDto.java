package com.omnichannel.domain.auth.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record UserHistoryItemDto(
        UUID id,
        String type,
        String previousValue,
        String newValue,
        String secondaryValue,
        LocalDateTime changedAt,
        LocalDateTime effectiveTo,
        String changedBy,
        String note,
        boolean current
) {
}