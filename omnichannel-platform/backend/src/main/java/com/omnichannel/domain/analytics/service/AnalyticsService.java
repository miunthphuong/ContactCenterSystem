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
import java.util.LinkedHashMap;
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

        long openConversations = conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.OPEN);
        long inProgressConversations = conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.IN_PROGRESS);
        long resolvedConversations = conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.RESOLVED);
        long totalConversations = conversationRepository.countByDeletedFalse();

        stats.put("openConversations", openConversations);
        stats.put("inProgressConversations", inProgressConversations);
        stats.put("resolvedConversations", resolvedConversations);
        stats.put("totalConversations", totalConversations);

        // Use countByStatusAndDeletedFalse to exclude soft-deleted tickets
        stats.put("openTickets", ticketRepository.countByStatusAndDeletedFalse(TicketStatus.OPEN));
        stats.put("inProgressTickets", ticketRepository.countByStatusAndDeletedFalse(TicketStatus.IN_PROGRESS));
        stats.put("resolvedTickets", ticketRepository.countByStatusAndDeletedFalse(TicketStatus.RESOLVED));
        stats.put("escalatedTickets", ticketRepository.countByStatusAndDeletedFalse(TicketStatus.ESCALATED));
        stats.put("totalTickets", ticketRepository.countByDeletedFalse());

        long pendingCampaigns = campaignRepository.countByStatus(CampaignStatus.SCHEDULED);
        long runningCampaigns = campaignRepository.countByStatus(CampaignStatus.RUNNING);
        stats.put("pendingCampaigns", pendingCampaigns);
        stats.put("runningCampaigns", runningCampaigns);
        stats.put("activeCampaigns", pendingCampaigns + runningCampaigns);

        // Average rating from surveys in last 30 days
        LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);
        Double avgRating = surveyRepository.getAverageRating(null, thirtyDaysAgo, LocalDateTime.now());
        double avgRatingValue = avgRating != null ? Math.round(avgRating * 100.0) / 100.0 : 0.0;
        stats.put("avgSatisfactionRating", avgRatingValue);
        // Keep satisfactionRate as 0-100 for percentage display
        stats.put("satisfactionRate", avgRating != null ? Math.round((avgRating / 5.0) * 100) : 0);

        // Channel distribution
        stats.put("byChannel", buildChannelDistribution());

        return stats;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getConversationStats(LocalDate from, LocalDate to) {
        Map<String, Object> stats = new HashMap<>();

        Map<String, Long> byStatus = new HashMap<>();
        long total = 0L;
        for (ConversationStatus status : ConversationStatus.values()) {
            long count = conversationRepository.countByStatusAndDeletedFalse(status);
            byStatus.put(status.name(), count);
            total += count;
        }
        stats.put("byStatus", byStatus);
        // Use sum of status counts (all non-deleted) instead of repository.count() which includes deleted
        stats.put("total", total);
        stats.put("from", from);
        stats.put("to", to);

        // Channel distribution for conversations
        stats.put("byChannel", buildChannelDistribution());

        return stats;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getTicketStats(LocalDate from, LocalDate to) {
        Map<String, Object> stats = new HashMap<>();

        Map<String, Long> byStatus = new HashMap<>();
        long total = 0L;
        for (TicketStatus status : TicketStatus.values()) {
            long count = ticketRepository.countByStatusAndDeletedFalse(status);
            byStatus.put(status.name(), count);
            total += count;
        }
        stats.put("byStatus", byStatus);
        // Use sum of status counts (all non-deleted) instead of repository.count() which includes deleted
        stats.put("total", total);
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

        long assignedCount = conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.ASSIGNED);
        long inProgressCount = conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.IN_PROGRESS);
        stats.put("totalAssignedConversations", assignedCount + inProgressCount);
        stats.put("resolvedConversations", conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.RESOLVED));
        stats.put("from", from);
        stats.put("to", to);

        return stats;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getDailyConversationTrend(LocalDate from, LocalDate to) {
        LocalDateTime fromDt = from.atStartOfDay();
        LocalDateTime toDt = to.atTime(23, 59, 59);

        // Build daily maps from DB results
        Map<String, Long> dailyConversations = new LinkedHashMap<>();
        for (Object[] row : conversationRepository.countDailyByCreatedAtBetween(fromDt, toDt)) {
            dailyConversations.put(row[0].toString(), ((Number) row[1]).longValue());
        }

        Map<String, Long> dailyResolved = new LinkedHashMap<>();
        for (Object[] row : conversationRepository.countDailyResolvedByCreatedAtBetween(fromDt, toDt)) {
            dailyResolved.put(row[0].toString(), ((Number) row[1]).longValue());
        }

        Map<String, Long> dailyTickets = new LinkedHashMap<>();
        for (Object[] row : ticketRepository.countDailyByCreatedAtBetween(fromDt, toDt)) {
            dailyTickets.put(row[0].toString(), ((Number) row[1]).longValue());
        }

        // Enumerate every day in range and fill 0 for missing days
        List<Map<String, Object>> trend = new ArrayList<>();
        LocalDate current = from;
        while (!current.isAfter(to)) {
            String dateKey = current.toString();
            Map<String, Object> dayData = new HashMap<>();
            dayData.put("date", dateKey);
            dayData.put("conversations", dailyConversations.getOrDefault(dateKey, 0L));
            dayData.put("resolved", dailyResolved.getOrDefault(dateKey, 0L));
            dayData.put("tickets", dailyTickets.getOrDefault(dateKey, 0L));
            trend.add(dayData);
            current = current.plusDays(1);
        }
        return trend;
    }

    /** Build channel distribution: channel type → count, sorted descending */
    private List<Map<String, Object>> buildChannelDistribution() {
        List<Object[]> rows = conversationRepository.countByChannelTypeGrouped();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : rows) {
            Map<String, Object> entry = new HashMap<>();
            entry.put("channel", row[0] != null ? row[0].toString() : "UNKNOWN");
            entry.put("count", ((Number) row[1]).longValue());
            result.add(entry);
        }
        // Sort descending by count
        result.sort((a, b) -> Long.compare((long) b.get("count"), (long) a.get("count")));
        return result;
    }
}
