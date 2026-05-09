package com.omnichannel.domain.chatbot.dto;

import com.omnichannel.domain.chatbot.entity.BotDataSourceStatus;
import com.omnichannel.domain.chatbot.entity.BotDataSourceType;

import java.time.LocalDateTime;
import java.util.UUID;

public record BotDataSourceDto(
        UUID id,
        String name,
        BotDataSourceType type,
        String sourceUrl,
        BotDataSourceStatus status,
        int chunkCount,
        String errorMsg,
        String originalContent,
        String uploadedBy,
        LocalDateTime uploadedAt,
        Boolean isActive,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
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
        String remotePath,
        String remoteConnectionStatus,
        LocalDateTime remoteConnectionTestedAt,
        // FILE specific
        boolean downloadable
) {}
