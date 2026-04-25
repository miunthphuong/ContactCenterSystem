package com.omnichannel.domain.loyalty.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record VoucherDto(
        UUID id,
        String code,
        String type,
        BigDecimal discountValue,
        BigDecimal minOrderAmount,
        BigDecimal maxDiscount,
        int usageLimit,
        int usedCount,
        LocalDateTime expiresAt,
        boolean active,
        UUID customerId,
        LocalDateTime createdAt
) {}
