package com.omnichannel.domain.conversation.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record CreateConversationRequest(
        @NotNull(message = "Customer ID is required") UUID customerId,
        @NotNull(message = "Channel ID is required") UUID channelId,
        String subject,
        String priority
) {}
