package com.omnichannel.domain.chatbot.dto;

public record ChatbotConfigDto(
        boolean enabled,
        String systemPrompt,
        String model,
        Integer maxTokens,
        String botName,
        // Anthropic
        boolean apiKeyConfigured,
        String apiKeyMasked,
        // Provider
        String provider,
        // Azure OpenAI
        String azureEndpoint,
        String azureDeployment,
        String azureApiVersion,
        String azureModel,
        boolean azureApiKeyConfigured,
        String azureApiKeyMasked
) {}
