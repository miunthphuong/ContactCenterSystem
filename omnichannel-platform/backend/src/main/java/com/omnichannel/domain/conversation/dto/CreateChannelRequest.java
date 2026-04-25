package com.omnichannel.domain.conversation.dto;

import com.omnichannel.domain.conversation.entity.ChannelType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateChannelRequest(
        @NotBlank(message = "Channel name is required") String name,
        @NotNull(message = "Channel type is required") ChannelType type,
        String pageId,
        String accountId,
        String identifier,
        String accessToken,
        String webhookUrl,
        String config
) {}
