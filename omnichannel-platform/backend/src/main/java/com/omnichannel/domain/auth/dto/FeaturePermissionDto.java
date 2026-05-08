package com.omnichannel.domain.auth.dto;

import com.omnichannel.domain.auth.entity.FeatureKey;

public record FeaturePermissionDto(
        FeatureKey featureKey,
        boolean canView,
        boolean canCreate,
        boolean canUpdate,
        boolean canDelete
) {
}
