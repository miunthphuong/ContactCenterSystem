package com.omnichannel.domain.conversation.dto;

import com.omnichannel.domain.conversation.entity.RoutingType;

import java.util.UUID;

public record RoutingSettingsDto(
        UUID id,
        RoutingType routingType,
        boolean enabled,
        UUID lastAssignedAgentId,
        String lastAssignedAgentName
) {}
