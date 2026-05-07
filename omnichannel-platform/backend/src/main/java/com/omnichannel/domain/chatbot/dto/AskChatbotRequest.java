package com.omnichannel.domain.chatbot.dto;

import jakarta.validation.constraints.NotBlank;

public record AskChatbotRequest(@NotBlank String question) {
}
