package com.omnichannel.domain.survey.dto;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

public record SurveyStatsDto(
        long totalResponses,
        double averageRating,
        double csatScore,
        double npsScore,
        Map<Integer, Long> ratingDistribution,
        LocalDate from,
        LocalDate to,
        UUID agentId
) {}
