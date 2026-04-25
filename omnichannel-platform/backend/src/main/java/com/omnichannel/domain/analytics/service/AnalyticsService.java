package com.omnichannel.domain.analytics.service;

import com.omnichannel.domain.conversation.entity.ConversationStatus;
import com.omnichannel.domain.conversation.repository.ConversationRepository;
import com.omnichannel.domain.customer.repository.CustomerRepository;
import com.omnichannel.domain.ticket.entity.TicketStatus;
import com.omnichannel.domain.ticket.repository.TicketRepository;
import com.omnichannel.domain.campaign.entity.CampaignStatus;
import com.omnichannel.domain.campaign.repository.CampaignRepository;
import com.omnichannel.domain.survey.repository.SurveyRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
@Slf4j
@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final ConversationRepository conversationRepository;
    private final CustomerRepository customerRepository;
    private final TicketRepository ticketRepository;
    private final CampaignRepository campaignRepository;
    private final SurveyRepository surveyRepository;

    @Transactional(readOnly = true)
    public Map<String, Object> getDashboardStats() {
        Map<String, Object> stats = new HashMap<>();

        stats.put("totalCustomers", customerRepository.countByDeletedFalse());
        stats.put("openConversations", conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.OPEN));
        stats.put("inProgressConversations", conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.IN_PROGRESS));
        stats.put("openTickets", ticketRepository.countByStatus(TicketStatus.OPEN));
        stats.put("escalatedTickets", ticketRepository.countByStatus(TicketStatus.ESCALATED));
        stats.put("pendingCampaigns", campaignRepository.countByStatus(CampaignStatus.SCHEDULED));
        stats.put("runningCampaigns", campaignRepository.countByStatus(CampaignStatus.RUNNING));

        // Average rating from surveys in last 30 days
        LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);
        Double avgRating = surveyRepository.getAverageRating(null, thirtyDaysAgo, LocalDateTime.now());
        stats.put("avgSatisfactionRating", avgRating != null ? Math.round(avgRating * 100.0) / 100.0 : 0.0);
        stats.put("satisfactionRate", avgRating != null ? (avgRating / 5.0) * 100 : 0.0);

        return stats;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getConversationStats(LocalDate from, LocalDate to) {
        Map<String, Object> stats = new HashMap<>();

        Map<String, Long> byStatus = new HashMap<>();
        for (ConversationStatus status : ConversationStatus.values()) {
            byStatus.put(status.name(), conversationRepository.countByStatusAndDeletedFalse(status));
        }
        stats.put("byStatus", byStatus);
        stats.put("total", conversationRepository.count());
        stats.put("from", from);
        stats.put("to", to);

        return stats;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getTicketStats(LocalDate from, LocalDate to) {
        Map<String, Object> stats = new HashMap<>();

        Map<String, Long> byStatus = new HashMap<>();
        for (TicketStatus status : TicketStatus.values()) {
            byStatus.put(status.name(), ticketRepository.countByStatus(status));
        }
        stats.put("byStatus", byStatus);
        stats.put("total", ticketRepository.count());
        stats.put("from", from);
        stats.put("to", to);

        return stats;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getAgentStats(LocalDate from, LocalDate to) {
        Map<String, Object> stats = new HashMap<>();

        LocalDateTime fromDt = from.atStartOfDay();
        LocalDateTime toDt = to.atTime(23, 59, 59);

        Double avgRating = surveyRepository.getAverageRating(null, fromDt, toDt);
        stats.put("avgSatisfactionRating", avgRating != null ? Math.round(avgRating * 100.0) / 100.0 : 0.0);
        stats.put("totalAssignedConversations",
                conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.ASSIGNED)
                        + conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.IN_PROGRESS));
        stats.put("resolvedConversations",
                conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.RESOLVED));
        stats.put("from", from);
        stats.put("to", to);

        return stats;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getDailyConversationTrend(LocalDate from, LocalDate to) {
        List<Map<String, Object>> trend = new ArrayList<>();
        LocalDate current = from;
        while (!current.isAfter(to)) {
            Map<String, Object> dayData = new HashMap<>();
            dayData.put("date", current.toString());
            // In a real implementation, query conversations grouped by date.
            // Here we return the current totals as a placeholder per day.
            dayData.put("open", conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.OPEN));
            dayData.put("resolved", conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.RESOLVED));
            trend.add(dayData);
            current = current.plusDays(1);
        }
        return trend;
    }
}
