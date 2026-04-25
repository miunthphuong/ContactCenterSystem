package com.omnichannel.domain.customer.dto;

import com.omnichannel.domain.customer.entity.CustomerStage;
import com.omnichannel.domain.customer.entity.Gender;
import com.omnichannel.domain.customer.entity.MemberRank;
import jakarta.validation.constraints.Email;

import java.math.BigDecimal;
import java.time.LocalDate;

public record UpdateCustomerRequest(
        String fullName,
        String phone,
        @Email(message = "Invalid email format") String email,
        String avatar,
        Gender gender,
        LocalDate birthday,
        String address,
        String city,
        String country,
        MemberRank memberRank,
        CustomerStage stage,
        BigDecimal lifetimeValue,
        String notes,
        String source,
        String externalId
) {}
