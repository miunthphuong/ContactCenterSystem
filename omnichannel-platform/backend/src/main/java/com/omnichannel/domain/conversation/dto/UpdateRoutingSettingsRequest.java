package com.omnichannel.domain.conversation.dto;

import com.omnichannel.domain.conversation.entity.RoutingType;
import jakarta.validation.constraints.NotNull;

public record UpdateRoutingSettingsRequest(
        @NotNull RoutingType routingType,
        boolean enabled
) {}
