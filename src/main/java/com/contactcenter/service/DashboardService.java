package com.contactcenter.service;

import com.contactcenter.dto.DashboardMetrics;
import com.contactcenter.entity.TicketStatus;
import com.contactcenter.entity.UserRole;
import com.contactcenter.entity.UserStatus;
import com.contactcenter.repository.TicketRepository;
import com.contactcenter.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.EnumMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class DashboardService {
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    public DashboardMetrics getMetrics() {
        long totalTickets = ticketRepository.count();
        long openTickets = ticketRepository.countByStatus(TicketStatus.OPEN);
        long activeAgents = userRepository.countByRoleAndStatus(UserRole.AGENT, UserStatus.ACTIVE);
        Map<String, Long> ticketsByStatus = new EnumMap<>(TicketStatus.class);
        for (TicketStatus status : TicketStatus.values()) {
            ticketsByStatus.put(status.name(), ticketRepository.countByStatus(status));
        }
        // SLA: tickets resolved / tickets created (last 30 days)
        long createdLast30 = ticketRepository.countCreatedInLastDays(30);
        long resolvedLast30 = ticketRepository.countResolvedInLastDays(30);
        double slaRate = createdLast30 > 0 ? (resolvedLast30 * 100.0 / createdLast30) : 100.0;
        return DashboardMetrics.builder()
                .totalTickets(totalTickets)
                .openTickets(openTickets)
                .activeAgents(activeAgents)
                .ticketsByStatus(ticketsByStatus)
                .slaRate(slaRate)
                .build();
    }
}
