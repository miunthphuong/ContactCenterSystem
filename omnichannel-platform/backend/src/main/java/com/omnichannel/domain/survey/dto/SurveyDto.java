package com.omnichannel.domain.survey.dto;

import com.omnichannel.domain.conversation.entity.ChannelType;
import com.omnichannel.domain.survey.entity.SurveyType;

import java.time.LocalDateTime;
import java.util.UUID;

public record SurveyDto(
        UUID id,
        SurveyType type,
        UUID conversationId,
        UUID ticketId,
        UUID agentId,
        UUID customerId,
        int rating,
        String feedback,
        ChannelType channel,
        String sessionId,
        LocalDateTime createdAt
) {}
