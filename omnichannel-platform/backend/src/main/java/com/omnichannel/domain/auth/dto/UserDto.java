package com.omnichannel.domain.auth.dto;

import com.omnichannel.domain.auth.entity.Role;
import com.omnichannel.domain.auth.entity.UserStatus;

import java.time.LocalDateTime;
import java.util.UUID;

public record UserDto(
        UUID id,
        String fullName,
        String email,
        String phone,
        String avatar,
        Role role,
        UserStatus status,
        String department,
        LocalDateTime lastLoginAt,
        LocalDateTime createdAt,
        String employeeId
) {}
