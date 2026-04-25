package com.omnichannel.domain.loyalty.dto;

import com.omnichannel.domain.loyalty.entity.LoyaltyStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public record LoyaltyProgramDto(
        UUID id,
        String name,
        String description,
        LoyaltyStatus status,
        double pointsPerAmount,
        LocalDate startDate,
        LocalDate endDate,
        LocalDateTime createdAt
) {}
