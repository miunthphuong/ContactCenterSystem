package com.omnichannel.domain.customer.dto;

import com.omnichannel.domain.customer.entity.CustomerStage;
import com.omnichannel.domain.customer.entity.Gender;
import com.omnichannel.domain.customer.entity.MemberRank;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateCustomerRequest(
        @NotBlank(message = "Full name is required") String fullName,
        @Size(max = 20, message = "Phone must be at most 20 characters") String phone,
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
