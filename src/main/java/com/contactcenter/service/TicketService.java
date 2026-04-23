package com.contactcenter.service;

import com.contactcenter.entity.*;
import com.contactcenter.exception.ApiException;
import com.contactcenter.exception.ResourceNotFoundException;
import com.contactcenter.repository.TicketRepository;
import com.contactcenter.repository.UserRepository;
import com.contactcenter.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Service for managing tickets and auto-assignment logic
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TicketService {

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final CustomerRepository customerRepository;
    private final AtomicInteger roundRobinIndex = new AtomicInteger(0);

    /**
     * Create a new ticket with optional auto-assignment
     */
    @Transactional
    public Ticket createTicket(String title, String description, Long customerId, 
                              String category, String priority, Boolean autoAssign) {
        log.info("Creating new ticket for customer: {}", customerId);

        // Verify customer exists
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer", "id", customerId));

        // Create ticket
        Ticket ticket = Ticket.builder()
                .title(title)
                .description(description)
                .customer(customer)
                .category(category)
                .status(TicketStatus.OPEN)
                .priority(getPriority(priority))
                .build();

        Ticket savedTicket = ticketRepository.save(ticket);
        log.info("Ticket created with ID: {}", savedTicket.getId());

        // Auto-assign if enabled
        if (autoAssign != null ? autoAssign : true) {
            assignTicketToAvailableAgent(savedTicket.getId());
        }

        return savedTicket;
    }

    /**
     * Get ticket by ID
     */
    @Transactional(readOnly = true)
    public Ticket getTicketById(Long ticketId) {
        return ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket", "id", ticketId));
    }

    /**
     * Get all tickets with pagination
     */
    @Transactional(readOnly = true)
    public Page<Ticket> getAllTickets(int page, int size, String sortBy) {
        log.info("Fetching all tickets - page: {}, size: {}, sortBy: {}", page, size, sortBy);
        Pageable pageable = PageRequest.of(page, size, Sort.by(sortBy).descending());
        return ticketRepository.findAll(pageable);
    }

    /**
     * Get tickets by customer
     */
    @Transactional(readOnly = true)
    public Page<Ticket> getTicketsByCustomer(Long customerId, int page, int size) {
        log.info("Fetching tickets for customer: {}", customerId);
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ticketRepository.findByCustomerId(customerId, pageable);
    }

    /**
     * Get tickets assigned to an agent
     */
    @Transactional(readOnly = true)
    public List<Ticket> getTicketsByAgent(Long agentId) {
        log.info("Fetching tickets for agent: {}", agentId);
        return ticketRepository.findByAssignedAgentId(agentId);
    }

    /**
     * Get open tickets (not closed/resolved)
     */
    @Transactional(readOnly = true)
    public List<Ticket> getOpenTickets() {
        log.info("Fetching open tickets");
        return ticketRepository.findOpenTickets();
    }

    /**
     * Get tickets by status
     */
    @Transactional(readOnly = true)
    public Page<Ticket> getTicketsByStatus(TicketStatus status, int page, int size) {
        log.info("Fetching tickets with status: {}", status);
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ticketRepository.findByStatus(status, pageable);
    }

    /**
     * Get unassigned open tickets
     */
    @Transactional(readOnly = true)
    public List<Ticket> getUnassignedTickets() {
        log.info("Fetching unassigned open tickets");
        return ticketRepository.findUnassignedOpenTickets();
    }

    /**
     * Get agent's open tickets (IN_PROGRESS or OPEN)
     */
    @Transactional(readOnly = true)
    public List<Ticket> getAgentOpenTickets(Long agentId) {
        log.info("Fetching open tickets for agent: {}", agentId);
        return ticketRepository.findOpenTicketsByAgentId(agentId);
    }

    /**
     * Assign ticket to a specific agent
     */
    @Transactional
    public Ticket assignTicketToAgent(Long ticketId, Long agentId) {
        log.info("Assigning ticket {} to agent {}", ticketId, agentId);

        Ticket ticket = getTicketById(ticketId);

        // Verify agent exists
        User agent = userRepository.findById(agentId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", agentId));

        // Verify agent is an AGENT or SUPERVISOR
        if (agent.getRole() != UserRole.AGENT && agent.getRole() != UserRole.SUPERVISOR) {
            throw new ApiException("User is not an agent", "INVALID_AGENT_ROLE", 400);
        }

        // Verify agent is active
        if (agent.getStatus() != UserStatus.ACTIVE) {
            throw new ApiException("Agent is not active", "AGENT_NOT_ACTIVE", 400);
        }

        ticket.setAssignedAgent(agent);
        if (ticket.getStatus() == TicketStatus.OPEN) {
            ticket.setStatus(TicketStatus.IN_PROGRESS);
        }

        Ticket updatedTicket = ticketRepository.save(ticket);
        log.info("Ticket {} assigned to agent {}", ticketId, agentId);

        return updatedTicket;
    }

    /**
     * Auto-assign ticket using round-robin algorithm
     */
    @Transactional
    public Ticket assignTicketToAvailableAgent(Long ticketId) {
        log.info("Auto-assigning ticket {} using round-robin", ticketId);

        Ticket ticket = getTicketById(ticketId);

        // Get all active agents with AGENT role
        List<User> availableAgents = userRepository.findAllByRoleAndActive(UserRole.AGENT);

        if (availableAgents.isEmpty()) {
            log.warn("No available agents for auto-assignment");
            return ticket;
        }

        // Get agent with lowest open ticket count (load balancing)
        User selectedAgent = availableAgents.stream()
                .min((a, b) -> Long.compare(
                        ticketRepository.countByAssignedAgentId(a.getId()),
                        ticketRepository.countByAssignedAgentId(b.getId())
                ))
                .orElse(availableAgents.get(0));

        log.info("Selected agent {} for auto-assignment (open tickets: {})", 
                selectedAgent.getId(), 
                ticketRepository.countByAssignedAgentId(selectedAgent.getId()));

        return assignTicketToAgent(ticketId, selectedAgent.getId());
    }

    /**
     * Update ticket status
     */
    @Transactional
    public Ticket updateTicketStatus(Long ticketId, String newStatus) {
        log.info("Updating ticket {} status to {}", ticketId, newStatus);

        Ticket ticket = getTicketById(ticketId);

        try {
            TicketStatus status = TicketStatus.valueOf(newStatus.toUpperCase());
            
            // Validate status workflow
            validateStatusTransition(ticket.getStatus(), status);

            ticket.setStatus(status);

            // Set resolution timestamps
            if (status == TicketStatus.RESOLVED) {
                ticket.setResolvedAt(LocalDateTime.now());
            } else if (status == TicketStatus.CLOSED) {
                ticket.setClosedAt(LocalDateTime.now());
            }

            Ticket updatedTicket = ticketRepository.save(ticket);
            log.info("Ticket {} status updated to {}", ticketId, status);

            return updatedTicket;
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid ticket status: " + newStatus, "INVALID_STATUS", 400);
        }
    }

    /**
     * Update ticket
     */
    @Transactional
    public Ticket updateTicket(Long ticketId, String title, String description, 
                              String status, String priority, String category, 
                              Long assignedAgentId, String resolutionNotes) {
        log.info("Updating ticket: {}", ticketId);

        Ticket ticket = getTicketById(ticketId);

        if (title != null && !title.isEmpty()) {
            ticket.setTitle(title);
        }

        if (description != null && !description.isEmpty()) {
            ticket.setDescription(description);
        }

        if (status != null && !status.isEmpty()) {
            try {
                TicketStatus newStatus = TicketStatus.valueOf(status.toUpperCase());
                validateStatusTransition(ticket.getStatus(), newStatus);
                ticket.setStatus(newStatus);

                if (newStatus == TicketStatus.RESOLVED) {
                    ticket.setResolvedAt(LocalDateTime.now());
                } else if (newStatus == TicketStatus.CLOSED) {
                    ticket.setClosedAt(LocalDateTime.now());
                }
            } catch (IllegalArgumentException e) {
                throw new ApiException("Invalid ticket status: " + status, "INVALID_STATUS", 400);
            }
        }

        if (priority != null && !priority.isEmpty()) {
            ticket.setPriority(getPriority(priority));
        }

        if (category != null && !category.isEmpty()) {
            ticket.setCategory(category);
        }

        if (assignedAgentId != null) {
            User agent = userRepository.findById(assignedAgentId)
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", assignedAgentId));
            ticket.setAssignedAgent(agent);
        }

        if (resolutionNotes != null && !resolutionNotes.isEmpty()) {
            ticket.setResolutionNotes(resolutionNotes);
        }

        Ticket updatedTicket = ticketRepository.save(ticket);
        log.info("Ticket {} updated successfully", ticketId);

        return updatedTicket;
    }

    /**
     * Close/Resolve ticket
     */
    @Transactional
    public Ticket resolveTicket(Long ticketId, String resolutionNotes) {
        log.info("Resolving ticket: {}", ticketId);

        Ticket ticket = getTicketById(ticketId);

        if (ticket.getStatus() == TicketStatus.CLOSED) {
            throw new ApiException("Ticket is already closed", "TICKET_ALREADY_CLOSED", 400);
        }

        ticket.setStatus(TicketStatus.RESOLVED);
        ticket.setResolvedAt(LocalDateTime.now());

        if (resolutionNotes != null && !resolutionNotes.isEmpty()) {
            ticket.setResolutionNotes(resolutionNotes);
        }

        Ticket updatedTicket = ticketRepository.save(ticket);
        log.info("Ticket {} resolved", ticketId);

        return updatedTicket;
    }

    /**
     * Close ticket
     */
    @Transactional
    public Ticket closeTicket(Long ticketId) {
        log.info("Closing ticket: {}", ticketId);

        Ticket ticket = getTicketById(ticketId);

        if (ticket.getStatus() == TicketStatus.CLOSED) {
            throw new ApiException("Ticket is already closed", "TICKET_ALREADY_CLOSED", 400);
        }

        ticket.setStatus(TicketStatus.CLOSED);
        ticket.setClosedAt(LocalDateTime.now());

        Ticket updatedTicket = ticketRepository.save(ticket);
        log.info("Ticket {} closed", ticketId);

        return updatedTicket;
    }

    /**
     * Reopen ticket
     */
    @Transactional
    public Ticket reopenTicket(Long ticketId) {
        log.info("Reopening ticket: {}", ticketId);

        Ticket ticket = getTicketById(ticketId);

        if (ticket.getStatus() != TicketStatus.CLOSED && ticket.getStatus() != TicketStatus.RESOLVED) {
            throw new ApiException("Only closed or resolved tickets can be reopened", "CANNOT_REOPEN", 400);
        }

        ticket.setStatus(TicketStatus.REOPENED);
        ticket.setResolvedAt(null);
        ticket.setClosedAt(null);

        Ticket updatedTicket = ticketRepository.save(ticket);
        log.info("Ticket {} reopened", ticketId);

        return updatedTicket;
    }

    /**
     * Escalate ticket
     */
    @Transactional
    public Ticket escalateTicket(Long ticketId) {
        log.info("Escalating ticket: {}", ticketId);

        Ticket ticket = getTicketById(ticketId);

        if (ticket.getStatus() == TicketStatus.CLOSED || ticket.getStatus() == TicketStatus.RESOLVED) {
            throw new ApiException("Cannot escalate closed or resolved tickets", "CANNOT_ESCALATE", 400);
        }

        ticket.setStatus(TicketStatus.ESCALATED);
        ticket.setPriority(TicketPriority.CRITICAL);

        // Reassign to supervisor if possible
        List<User> supervisors = userRepository.findAllByRoleAndActive(UserRole.SUPERVISOR);
        if (!supervisors.isEmpty()) {
            User supervisor = supervisors.get(0);
            ticket.setAssignedAgent(supervisor);
        }

        Ticket updatedTicket = ticketRepository.save(ticket);
        log.info("Ticket {} escalated", ticketId);

        return updatedTicket;
    }

    /**
     * Delete ticket (soft delete by status)
     */
    @Transactional
    public void deleteTicket(Long ticketId) {
        log.info("Deleting ticket: {}", ticketId);

        Ticket ticket = getTicketById(ticketId);

        if (ticket.getStatus() != TicketStatus.OPEN && ticket.getStatus() != TicketStatus.CLOSED) {
            throw new ApiException("Cannot delete tickets that are in progress", "CANNOT_DELETE_TICKET", 400);
        }

        ticketRepository.deleteById(ticketId);
        log.info("Ticket {} deleted", ticketId);
    }

    /**
     * Get ticket count by status
     */
    @Transactional(readOnly = true)
    public long getTicketCountByStatus(TicketStatus status) {
        return ticketRepository.countByStatus(status);
    }

    /**
     * Get total open tickets count
     */
    @Transactional(readOnly = true)
    public long getTotalOpenTicketsCount() {
        long openCount = ticketRepository.countByStatus(TicketStatus.OPEN);
        long inProgressCount = ticketRepository.countByStatus(TicketStatus.IN_PROGRESS);
        return openCount + inProgressCount;
    }

    /**
     * Validate status transition
     */
    private void validateStatusTransition(TicketStatus currentStatus, TicketStatus newStatus) {
        log.debug("Validating status transition from {} to {}", currentStatus, newStatus);

        // Define allowed transitions
        boolean allowed = switch (currentStatus) {
            case OPEN -> newStatus == TicketStatus.IN_PROGRESS || newStatus == TicketStatus.ON_HOLD;
            case IN_PROGRESS -> newStatus == TicketStatus.RESOLVED || newStatus == TicketStatus.ON_HOLD 
                    || newStatus == TicketStatus.ESCALATED;
            case ON_HOLD -> newStatus == TicketStatus.IN_PROGRESS || newStatus == TicketStatus.RESOLVED;
            case RESOLVED -> newStatus == TicketStatus.CLOSED || newStatus == TicketStatus.REOPENED;
            case CLOSED -> newStatus == TicketStatus.REOPENED;
            case REOPENED -> newStatus == TicketStatus.IN_PROGRESS || newStatus == TicketStatus.RESOLVED;
            case ESCALATED -> newStatus == TicketStatus.RESOLVED || newStatus == TicketStatus.IN_PROGRESS;
        };

        if (!allowed) {
            throw new ApiException(
                    String.format("Invalid status transition from %s to %s", currentStatus, newStatus),
                    "INVALID_STATUS_TRANSITION",
                    400
            );
        }
    }

    /**
     * Convert priority string to enum
     */
    private TicketPriority getPriority(String priority) {
        if (priority == null || priority.isEmpty()) {
            return TicketPriority.MEDIUM;
        }

        try {
            return TicketPriority.valueOf(priority.toUpperCase());
        } catch (IllegalArgumentException e) {
            return TicketPriority.MEDIUM;
        }
    }
}
