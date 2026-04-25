package com.omnichannel.domain.loyalty.dto;

import com.omnichannel.domain.loyalty.entity.PointTransactionType;

import java.time.LocalDateTime;
import java.util.UUID;

public record PointTransactionDto(
        UUID id,
        UUID customerId,
        PointTransactionType type,
        int points,
        String description,
        String referenceId,
        String referenceType,
        LocalDateTime expiresAt,
        LocalDateTime createdAt
) {}
