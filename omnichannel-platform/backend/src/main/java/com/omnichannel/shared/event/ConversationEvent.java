package com.omnichannel.shared.event;

import com.omnichannel.domain.conversation.dto.MessageDto;

import java.time.LocalDateTime;
import java.util.UUID;

public record ConversationEvent(
        UUID conversationId,
        UUID customerId,
        UUID agentId,
        MessageDto message,
        String eventType,
        LocalDateTime timestamp
) {}
