package com.contactcenter.controller;

import com.contactcenter.dto.CreateTicketRequest;
import com.contactcenter.dto.TicketResponse;
import com.contactcenter.dto.UpdateTicketRequest;
import com.contactcenter.entity.Ticket;
import com.contactcenter.entity.TicketStatus;
import com.contactcenter.service.TicketService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller for ticket management REST endpoints
 */
@Slf4j
@RestController
@RequestMapping("/api/tickets")
@RequiredArgsConstructor
@CrossOrigin(maxAge = 3600)
public class TicketController {

    private final TicketService ticketService;

    /**
     * Create new ticket
     * POST /api/tickets
     */
    @PostMapping
    @PreAuthorize("hasRole('AGENT') or hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<TicketResponse> createTicket(@Valid @RequestBody CreateTicketRequest request) {
        log.info("Creating new ticket for customer: {}", request.getCustomerId());

        Ticket ticket = ticketService.createTicket(
                request.getTitle(),
                request.getDescription(),
                request.getCustomerId(),
                request.getCategory(),
                request.getPriority(),
                request.isAutoAssign()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(mapToResponse(ticket));
    }

    /**
     * Get ticket by ID
     * GET /api/tickets/{ticketId}
     */
    @GetMapping("/{ticketId}")
    @PreAuthorize("hasRole('AGENT') or hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<TicketResponse> getTicket(@PathVariable Long ticketId) {
        log.info("Fetching ticket: {}", ticketId);

        Ticket ticket = ticketService.getTicketById(ticketId);
        return ResponseEntity.ok(mapToResponse(ticket));
    }

    /**
     * Get all tickets with pagination
     * GET /api/tickets?page=0&size=10&sortBy=createdAt
     */
    @GetMapping
    @PreAuthorize("hasRole('AGENT') or hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<Page<TicketResponse>> getAllTickets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy) {
        log.info("Fetching all tickets - page: {}, size: {}", page, size);

        Page<Ticket> tickets = ticketService.getAllTickets(page, size, sortBy);
        return ResponseEntity.ok(tickets.map(this::mapToResponse));
    }

    /**
     * Get tickets by customer
     * GET /api/tickets/customer/{customerId}
     */
    @GetMapping("/customer/{customerId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Page<TicketResponse>> getTicketsByCustomer(
            @PathVariable Long customerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        log.info("Fetching tickets for customer: {}", customerId);

        Page<Ticket> tickets = ticketService.getTicketsByCustomer(customerId, page, size);
        return ResponseEntity.ok(tickets.map(this::mapToResponse));
    }

    /**
     * Get tickets by agent
     * GET /api/tickets/agent/{agentId}
     */
    @GetMapping("/agent/{agentId}")
    @PreAuthorize("hasRole('SUPERVISOR') or hasRole('ADMIN') or @ticketController.isOwnerOrAdmin(#agentId)")
    public ResponseEntity<List<TicketResponse>> getTicketsByAgent(@PathVariable Long agentId) {
        log.info("Fetching tickets for agent: {}", agentId);

        List<Ticket> tickets = ticketService.getTicketsByAgent(agentId);
        return ResponseEntity.ok(tickets.stream().map(this::mapToResponse).toList());
    }

    /**
     * Get open tickets
     * GET /api/tickets/open/all
     */
    @GetMapping("/open/all")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<List<TicketResponse>> getOpenTickets() {
        log.info("Fetching open tickets");

        List<Ticket> tickets = ticketService.getOpenTickets();
        return ResponseEntity.ok(tickets.stream().map(this::mapToResponse).toList());
    }

    /**
     * Get unassigned tickets
     * GET /api/tickets/unassigned
     */
    @GetMapping("/unassigned")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<List<TicketResponse>> getUnassignedTickets() {
        log.info("Fetching unassigned tickets");

        List<Ticket> tickets = ticketService.getUnassignedTickets();
        return ResponseEntity.ok(tickets.stream().map(this::mapToResponse).toList());
    }

    /**
     * Get tickets by status
     * GET /api/tickets/status/{status}
     */
    @GetMapping("/status/{status}")
    @PreAuthorize("hasRole('AGENT') or hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<Page<TicketResponse>> getTicketsByStatus(
            @PathVariable String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        log.info("Fetching tickets with status: {}", status);

        try {
            TicketStatus ticketStatus = TicketStatus.valueOf(status.toUpperCase());
            Page<Ticket> tickets = ticketService.getTicketsByStatus(ticketStatus, page, size);
            return ResponseEntity.ok(tickets.map(this::mapToResponse));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    /**
     * Update ticket
     * PUT /api/tickets/{ticketId}
     */
    @PutMapping("/{ticketId}")
    @PreAuthorize("hasRole('AGENT') or hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<TicketResponse> updateTicket(
            @PathVariable Long ticketId,
            @Valid @RequestBody UpdateTicketRequest request) {
        log.info("Updating ticket: {}", ticketId);

        Ticket ticket = ticketService.updateTicket(
                ticketId,
                request.getTitle(),
                request.getDescription(),
                request.getStatus(),
                request.getPriority(),
                request.getCategory(),
                request.getAssignedAgentId(),
                request.getResolutionNotes()
        );

        return ResponseEntity.ok(mapToResponse(ticket));
    }

    /**
     * Assign ticket to agent
     * POST /api/tickets/{ticketId}/assign/{agentId}
     */
    @PostMapping("/{ticketId}/assign/{agentId}")
    @PreAuthorize("hasRole('SUPERVISOR') or hasRole('ADMIN')")
    public ResponseEntity<TicketResponse> assignTicket(
            @PathVariable Long ticketId,
            @PathVariable Long agentId) {
        log.info("Assigning ticket {} to agent {}", ticketId, agentId);

        Ticket ticket = ticketService.assignTicketToAgent(ticketId, agentId);
        return ResponseEntity.ok(mapToResponse(ticket));
    }

    /**
     * Auto-assign ticket (round-robin)
     * POST /api/tickets/{ticketId}/auto-assign
     */
    @PostMapping("/{ticketId}/auto-assign")
    @PreAuthorize("hasRole('SUPERVISOR') or hasRole('ADMIN')")
    public ResponseEntity<TicketResponse> autoAssignTicket(@PathVariable Long ticketId) {
        log.info("Auto-assigning ticket: {}", ticketId);

        Ticket ticket = ticketService.assignTicketToAvailableAgent(ticketId);
        return ResponseEntity.ok(mapToResponse(ticket));
    }

    /**
     * Update ticket status
     * PATCH /api/tickets/{ticketId}/status
     */
    @PatchMapping("/{ticketId}/status")
    @PreAuthorize("hasRole('AGENT') or hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<TicketResponse> updateTicketStatus(
            @PathVariable Long ticketId,
            @RequestParam String status) {
        log.info("Updating ticket {} status to {}", ticketId, status);

        Ticket ticket = ticketService.updateTicketStatus(ticketId, status);
        return ResponseEntity.ok(mapToResponse(ticket));
    }

    /**
     * Resolve ticket
     * POST /api/tickets/{ticketId}/resolve
     */
    @PostMapping("/{ticketId}/resolve")
    @PreAuthorize("hasRole('AGENT') or hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<TicketResponse> resolveTicket(
            @PathVariable Long ticketId,
            @RequestParam(required = false) String resolutionNotes) {
        log.info("Resolving ticket: {}", ticketId);

        Ticket ticket = ticketService.resolveTicket(ticketId, resolutionNotes);
        return ResponseEntity.ok(mapToResponse(ticket));
    }

    /**
     * Close ticket
     * POST /api/tickets/{ticketId}/close
     */
    @PostMapping("/{ticketId}/close")
    @PreAuthorize("hasRole('AGENT') or hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<TicketResponse> closeTicket(@PathVariable Long ticketId) {
        log.info("Closing ticket: {}", ticketId);

        Ticket ticket = ticketService.closeTicket(ticketId);
        return ResponseEntity.ok(mapToResponse(ticket));
    }

    /**
     * Reopen ticket
     * POST /api/tickets/{ticketId}/reopen
     */
    @PostMapping("/{ticketId}/reopen")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<TicketResponse> reopenTicket(@PathVariable Long ticketId) {
        log.info("Reopening ticket: {}", ticketId);

        Ticket ticket = ticketService.reopenTicket(ticketId);
        return ResponseEntity.ok(mapToResponse(ticket));
    }

    /**
     * Escalate ticket
     * POST /api/tickets/{ticketId}/escalate
     */
    @PostMapping("/{ticketId}/escalate")
    @PreAuthorize("hasRole('AGENT') or hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<TicketResponse> escalateTicket(@PathVariable Long ticketId) {
        log.info("Escalating ticket: {}", ticketId);

        Ticket ticket = ticketService.escalateTicket(ticketId);
        return ResponseEntity.ok(mapToResponse(ticket));
    }

    /**
     * Delete ticket
     * DELETE /api/tickets/{ticketId}
     */
    @DeleteMapping("/{ticketId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteTicket(@PathVariable Long ticketId) {
        log.info("Deleting ticket: {}", ticketId);

        ticketService.deleteTicket(ticketId);
        return ResponseEntity.noContent().build();
    }

    /**
     * Get ticket statistics
     * GET /api/tickets/stats/summary
     */
    @GetMapping("/stats/summary")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERVISOR')")
    public ResponseEntity<TicketStatsResponse> getTicketStats() {
        log.info("Fetching ticket statistics");

        TicketStatsResponse stats = TicketStatsResponse.builder()
                .totalOpen(ticketService.getTicketCountByStatus(TicketStatus.OPEN))
                .totalInProgress(ticketService.getTicketCountByStatus(TicketStatus.IN_PROGRESS))
                .totalResolved(ticketService.getTicketCountByStatus(TicketStatus.RESOLVED))
                .totalClosed(ticketService.getTicketCountByStatus(TicketStatus.CLOSED))
                .totalEscalated(ticketService.getTicketCountByStatus(TicketStatus.ESCALATED))
                .totalOpen(ticketService.getTotalOpenTicketsCount())
                .build();

        return ResponseEntity.ok(stats);
    }

    /**
     * Map Ticket entity to TicketResponse DTO
     */
    private TicketResponse mapToResponse(Ticket ticket) {
        return TicketResponse.builder()
                .id(ticket.getId())
                .title(ticket.getTitle())
                .description(ticket.getDescription())
                .status(ticket.getStatus().name())
                .priority(ticket.getPriority().name())
                .category(ticket.getCategory())
                .resolutionNotes(ticket.getResolutionNotes())
                .customerId(ticket.getCustomer().getId())
                .customerName(ticket.getCustomer().getName())
                .customerPhone(ticket.getCustomer().getPhone())
                .assignedAgentId(ticket.getAssignedAgent() != null ? ticket.getAssignedAgent().getId() : null)
                .assignedAgentName(ticket.getAssignedAgent() != null ? ticket.getAssignedAgent().getFullName() : null)
                .createdAt(ticket.getCreatedAt())
                .updatedAt(ticket.getUpdatedAt())
                .resolvedAt(ticket.getResolvedAt())
                .closedAt(ticket.getClosedAt())
                .build();
    }

    /**
     * Helper method to check if user is owner or admin
     */
    public boolean isOwnerOrAdmin(Long userId) {
        return true;  // This would be implemented with proper user context
    }

    /**
     * Response class for ticket statistics
     */
    @lombok.Data
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    @lombok.Builder
    public static class TicketStatsResponse {
        private Long totalOpen;
        private Long totalInProgress;
        private Long totalResolved;
        private Long totalClosed;
        private Long totalEscalated;
    }
}
