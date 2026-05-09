package com.omnichannel.domain.chatbot.dto;

import com.omnichannel.domain.chatbot.entity.BotDataSourceType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateDataSourceRequest(
        @NotBlank String name,
        @NotNull BotDataSourceType type,
        String sourceUrl,
        String textContent,  // used when type == TEXT
        // API_JSON specific
        String apiUrl,
        String apiMethod,
        String apiHeaders,
        String apiBody,
        String apiJsonPath,
        // REMOTE_FILE specific
        String remoteProtocol,
        String remoteHost,
        Integer remotePort,
        String remoteUser,
        String remotePassword,
        String remoteKeyContent,
        String remotePath
) {}
