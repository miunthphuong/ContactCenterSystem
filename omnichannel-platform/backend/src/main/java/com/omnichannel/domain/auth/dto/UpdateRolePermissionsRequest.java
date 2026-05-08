package com.omnichannel.domain.auth.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record UpdateRolePermissionsRequest(
        @NotNull(message = "Permissions are required")
        List<@Valid FeaturePermissionItem> permissions
) {
    public record FeaturePermissionItem(
            @NotNull(message = "Feature key is required") String featureKey,
            boolean canView,
            boolean canCreate,
            boolean canUpdate,
            boolean canDelete
    ) {
    }
}
