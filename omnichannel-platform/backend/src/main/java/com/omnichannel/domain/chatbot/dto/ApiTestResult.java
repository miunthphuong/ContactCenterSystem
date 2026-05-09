package com.omnichannel.domain.chatbot.dto;

public record ApiTestResult(
        boolean success,
        String message,
        int statusCode,
        String sampleResponse,
        String prettyResponse
) {}
