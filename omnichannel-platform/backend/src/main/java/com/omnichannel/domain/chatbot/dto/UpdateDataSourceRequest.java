package com.omnichannel.domain.chatbot.dto;

public record UpdateDataSourceRequest(
        String name,
        String textContent,  // HTML from rich editor (backend will strip tags)
        // API_JSON specific
        String apiUrl,
        String apiMethod,
        String apiHeaders,
        String apiBody,
        String apiJsonPath
) {}
