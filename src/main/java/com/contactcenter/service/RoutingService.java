package com.contactcenter.service;

import com.contactcenter.entity.Ticket;
import com.contactcenter.entity.User;
import com.contactcenter.entity.UserRole;
import com.contactcenter.entity.UserStatus;
import com.contactcenter.exception.ApiException;
import com.contactcenter.repository.TicketRepository;
import com.contactcenter.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Slf4j
@Service
@RequiredArgsConstructor
public class RoutingService {
    private final UserRepository userRepository;
    private final TicketRepository ticketRepository;
    private final AgentStatusService agentStatusService;
    private final AtomicInteger roundRobinIndex = new AtomicInteger(0);

    /**
     * Assign ticket to available agent using round-robin and load balancing
     */
    @Transactional
    public Ticket assignTicketToAvailableAgent(Long ticketId) {
        List<User> availableAgents = userRepository.findAllByRoleAndActive(UserRole.AGENT);
        availableAgents = availableAgents.stream()
                .filter(agent -> agentStatusService.getStatus(agent.getId()) == AgentStatus.AVAILABLE)
                .toList();
        if (availableAgents.isEmpty()) {
            throw new ApiException("No available agents for assignment", "NO_AGENT_AVAILABLE", 409);
        }
        // Load balancing: assign to agent with fewest open tickets
        Optional<User> selected = availableAgents.stream()
                .min(Comparator.comparingLong(agent -> ticketRepository.countByAssignedAgentId(agent.getId())));
        User agent = selected.orElse(availableAgents.get(roundRobinIndex.getAndIncrement() % availableAgents.size()));
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ApiException("Ticket not found", "TICKET_NOT_FOUND", 404));
        ticket.setAssignedAgent(agent);
        ticketRepository.save(ticket);
        log.info("Ticket {} assigned to agent {}", ticketId, agent.getId());
        return ticket;
    }
}
