package com.omnichannel.domain.chatbot.dto;

import java.util.List;

public record RemoteConnectionTestResult(
        boolean success,
        String message,
        int fileCount,
        List<String> files
) {}
