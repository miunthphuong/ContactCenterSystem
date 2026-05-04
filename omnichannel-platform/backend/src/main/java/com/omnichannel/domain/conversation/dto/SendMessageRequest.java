package com.omnichannel.domain.conversation.dto;

import com.omnichannel.domain.conversation.entity.MessageType;

import java.util.UUID;

public record SendMessageRequest(
    UUID conversationId,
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
