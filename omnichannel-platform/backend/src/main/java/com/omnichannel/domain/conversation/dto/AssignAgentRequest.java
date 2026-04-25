package com.omnichannel.domain.conversation.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record AssignAgentRequest(
        @NotNull(message = "Agent ID is required") UUID agentId
) {}
