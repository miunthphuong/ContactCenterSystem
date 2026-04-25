package com.omnichannel.domain.conversation.dto;

import com.omnichannel.domain.conversation.entity.ChannelType;

import java.time.LocalDateTime;
import java.util.UUID;

public record ChannelDto(
        UUID id,
        String name,
        ChannelType type,
        String pageId,
        String accountId,
        String identifier,
        String webhookUrl,
        boolean active,
        String config,
        LocalDateTime createdAt
) {}
