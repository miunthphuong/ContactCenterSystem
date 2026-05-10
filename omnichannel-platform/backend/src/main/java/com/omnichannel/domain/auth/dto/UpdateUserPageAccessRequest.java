package com.omnichannel.domain.auth.dto;

import java.util.List;

public record UpdateUserPageAccessRequest(
        List<FeatureAccessItem> features
) {
    public record FeatureAccessItem(
            String featureKey,
            boolean canView,
            boolean canCreate,
            boolean canUpdate,
            boolean canDelete
    ) {}
}
