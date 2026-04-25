package com.omnichannel.domain.conversation.dto;

import com.omnichannel.domain.conversation.entity.MessageType;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record SendMessageRequest(
        @NotNull(message = "Conversation ID is required") UUID conversationId,
        MessageType messageType,
        String content,
        String fileUrl,
        String fileName,
        Long fileSize
) {
    public SendMessageRequest {
        if (messageType == null) messageType = MessageType.TEXT;
    }
}
