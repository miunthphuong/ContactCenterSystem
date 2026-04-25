package com.omnichannel.domain.auth.dto;

public record UpdateProfileRequest(
        String fullName,
        String phone,
        String department
) {}
