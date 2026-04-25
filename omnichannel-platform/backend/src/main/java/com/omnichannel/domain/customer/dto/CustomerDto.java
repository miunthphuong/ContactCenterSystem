package com.omnichannel.domain.customer.dto;

import com.omnichannel.domain.customer.entity.CustomerStage;
import com.omnichannel.domain.customer.entity.Gender;
import com.omnichannel.domain.customer.entity.MemberRank;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record CustomerDto(
        UUID id,
        String phone,
        String email,
        String fullName,
        String avatar,
        Gender gender,
        LocalDate birthday,
        String address,
        String city,
        String country,
        MemberRank memberRank,
        CustomerStage stage,
        Long totalPoints,
        BigDecimal lifetimeValue,
        String notes,
        String source,
        String externalId,
        List<String> tags,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
