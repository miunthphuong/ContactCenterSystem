package com.omnichannel.domain.conversation.dto;

import com.omnichannel.domain.conversation.entity.MessageType;
import com.omnichannel.domain.conversation.entity.SenderType;

import java.time.LocalDateTime;
import java.util.UUID;

public record MessageDto(
        UUID id,
        UUID conversationId,
        SenderType senderType,
        UUID senderId,
        String senderName,
        String senderAvatar,
        MessageType messageType,
        String content,
        String fileUrl,
        String fileName,
        Long fileSize,
        boolean isRead,
        boolean isDeleted,
        String metadata,
        LocalDateTime createdAt
) {}
