package com.omnichannel.domain.chatbot.dto;

import java.util.List;

public record AskChatbotResponse(
        String answer,
        List<String> references
) {
}
