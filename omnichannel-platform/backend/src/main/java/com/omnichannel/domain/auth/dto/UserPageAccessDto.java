package com.omnichannel.domain.auth.dto;

import com.omnichannel.domain.auth.entity.FeatureKey;

import java.util.List;
import java.util.UUID;

public record UserPageAccessDto(
        UUID userId,
        boolean hasOverride,
        List<FeatureAccessItem> features
) {
    public record FeatureAccessItem(
            FeatureKey featureKey,
            boolean canView,
            boolean canCreate,
            boolean canUpdate,
            boolean canDelete
    ) {}
}
