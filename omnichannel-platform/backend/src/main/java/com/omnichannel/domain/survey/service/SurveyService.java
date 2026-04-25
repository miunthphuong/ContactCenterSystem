package com.omnichannel.domain.survey.service;

import com.omnichannel.domain.survey.dto.CreateSurveyRequest;
import com.omnichannel.domain.survey.dto.SurveyDto;
import com.omnichannel.domain.survey.dto.SurveyStatsDto;
import com.omnichannel.domain.survey.entity.Survey;
import com.omnichannel.domain.survey.repository.SurveyRepository;
import com.omnichannel.shared.dto.PageResponse;
import com.omnichannel.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
@Slf4j
@Service
@RequiredArgsConstructor
public class SurveyService {

    private final SurveyRepository surveyRepository;

    @Transactional
    public SurveyDto submit(CreateSurveyRequest request) {
        Survey survey = Survey.builder()
                .type(request.type())
                .conversationId(request.conversationId())
                .ticketId(request.ticketId())
                .agentId(request.agentId())
                .customerId(request.customerId())
                .rating(request.rating())
                .feedback(request.feedback())
                .channel(request.channel())
                .sessionId(request.sessionId())
                .build();

        survey = surveyRepository.save(survey);
        log.info("Survey submitted: type={}, rating={}", survey.getType(), survey.getRating());
        return mapToDto(survey);
    }

    @Transactional(readOnly = true)
    public PageResponse<SurveyDto> getAll(Pageable pageable) {
        Page<SurveyDto> page = surveyRepository.findAllByDeletedFalse(pageable).map(this::mapToDto);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public SurveyDto getById(UUID id) {
        Survey survey = surveyRepository.findById(id)
                .filter(s -> !s.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Survey not found: " + id));
        return mapToDto(survey);
    }

    @Transactional(readOnly = true)
    public SurveyStatsDto getStats(LocalDate from, LocalDate to, UUID agentId) {
        LocalDateTime fromDt = from.atStartOfDay();
        LocalDateTime toDt = to.atTime(23, 59, 59);

        List<Survey> surveys = agentId != null
                ? surveyRepository.findByAgentIdAndCreatedAtBetween(agentId, fromDt, toDt)
                : surveyRepository.findByCreatedAtBetween(fromDt, toDt);

        long total = surveys.size();
        double avgRating = surveys.stream().mapToInt(Survey::getRating).average().orElse(0.0);

        // CSAT = % of ratings >= 4 (satisfied)
        long satisfied = surveys.stream().filter(s -> s.getRating() >= 4).count();
        double csatScore = total > 0 ? (double) satisfied / total * 100 : 0.0;

        // NPS = % promoters (5) - % detractors (1-2)
        long promoters = surveys.stream().filter(s -> s.getRating() == 5).count();
        long detractors = surveys.stream().filter(s -> s.getRating() <= 2).count();
        double npsScore = total > 0 ? (double) (promoters - detractors) / total * 100 : 0.0;

        Map<Integer, Long> distribution = new HashMap<>();
        for (int i = 1; i <= 5; i++) {
            final int rating = i;
            distribution.put(rating, surveys.stream().filter(s -> s.getRating() == rating).count());
        }

        return new SurveyStatsDto(total, avgRating, csatScore, npsScore, distribution, from, to, agentId);
    }

    private SurveyDto mapToDto(Survey s) {
        return new SurveyDto(
                s.getId(), s.getType(), s.getConversationId(), s.getTicketId(),
                s.getAgentId(), s.getCustomerId(), s.getRating(), s.getFeedback(),
                s.getChannel(), s.getSessionId(), s.getCreatedAt()
        );
    }
}
