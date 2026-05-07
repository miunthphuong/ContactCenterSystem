package com.omnichannel.domain.conversation.dto;

import com.omnichannel.domain.conversation.entity.ChannelType;
import com.omnichannel.domain.conversation.entity.ConversationStatus;

import java.time.LocalDateTime;
import java.util.UUID;

public record ConversationDto(
        UUID id,
        UUID customerId,
        String customerName,
        String customerPhone,
        UUID channelId,
        String channelName,
        ChannelType channelType,
        UUID assignedAgentId,
        String agentName,
        ConversationStatus status,
        String priority,
        String subject,
        String lastMessageContent,
        LocalDateTime lastMessageAt,
        int unreadCount,
        long messageCount,
        boolean hasBotMessage,
        boolean hasAgentMessage,
        boolean isPinned,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
