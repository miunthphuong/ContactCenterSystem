package com.omnichannel.domain.loyalty.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record CustomerLoyaltyDto(
        UUID id,
        UUID customerId,
        String customerName,
        UUID programId,
        String programName,
        UUID currentTierId,
        String currentTierName,
        String tierBadgeColor,
        int currentPoints,
        int totalEarnedPoints,
        int totalRedeemedPoints,
        LocalDateTime joinedAt,
        LocalDateTime createdAt
) {}
