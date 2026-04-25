package com.omnichannel.domain.loyalty.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record EarnPointsRequest(
        @NotNull UUID customerId,
        @Min(value = 1, message = "Points must be at least 1") int points,
        String description,
        String referenceId,
        String referenceType
) {}
