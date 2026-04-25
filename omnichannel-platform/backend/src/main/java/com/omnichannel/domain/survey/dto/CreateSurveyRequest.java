package com.omnichannel.domain.survey.dto;

import com.omnichannel.domain.conversation.entity.ChannelType;
import com.omnichannel.domain.survey.entity.SurveyType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record CreateSurveyRequest(
        @NotNull(message = "Survey type is required") SurveyType type,
        UUID conversationId,
        UUID ticketId,
        UUID agentId,
        UUID customerId,
        @Min(value = 1, message = "Rating must be at least 1")
        @Max(value = 5, message = "Rating must be at most 5") int rating,
        String feedback,
        ChannelType channel,
        String sessionId
) {}
