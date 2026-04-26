package com.omnichannel.domain.chatbot.dto;

public record UpdateChatbotConfigRequest(
        Boolean enabled,
        String systemPrompt,
        String model,
        Integer maxTokens,
        String botName,
        String apiKey,          // null = keep; blank = clear; value = update
        // Provider
        String provider,
        // Azure OpenAI
        String azureEndpoint,
        String azureDeployment,
        String azureApiVersion,
        String azureModel,
        String azureApiKey      // null = keep; blank = clear; value = update
) {}
