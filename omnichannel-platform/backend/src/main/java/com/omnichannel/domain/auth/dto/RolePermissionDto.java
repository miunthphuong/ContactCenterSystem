package com.omnichannel.domain.auth.dto;

import com.omnichannel.domain.auth.entity.Role;

import java.util.List;

public record RolePermissionDto(
        Role role,
        List<FeaturePermissionDto> permissions
) {
}
