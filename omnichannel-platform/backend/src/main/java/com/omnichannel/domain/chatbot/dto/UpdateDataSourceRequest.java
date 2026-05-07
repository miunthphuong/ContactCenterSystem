package com.omnichannel.domain.chatbot.dto;

public record UpdateDataSourceRequest(
        String name,
        String textContent  // HTML from rich editor (backend will strip tags)
) {}
