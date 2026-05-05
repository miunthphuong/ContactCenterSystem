package com.omnichannel.domain.ticket.controller;

import com.omnichannel.domain.ticket.dto.*;
import com.omnichannel.domain.ticket.entity.TicketStatus;
import com.omnichannel.domain.ticket.service.TicketService;
import com.omnichannel.shared.dto.ApiResponse;
import com.omnichannel.shared.dto.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/v1/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final TicketService ticketService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<TicketDto>>> getAll(
            Pageable pageable,
            @RequestParam(required = false) TicketStatus status,
            @RequestParam(required = false) UUID customerId) {
        return ResponseEntity.ok(ApiResponse.ok(ticketService.getAll(pageable, status, customerId)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TicketDto>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(ticketService.getById(id)));
    }

    @GetMapping("/number/{number}")
    public ResponseEntity<ApiResponse<TicketDto>> getByNumber(@PathVariable String number) {
        return ResponseEntity.ok(ApiResponse.ok(ticketService.getByNumber(number)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<TicketDto>> create(@Valid @RequestBody CreateTicketRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Ticket created", ticketService.create(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<TicketDto>> update(
            @PathVariable UUID id, @RequestBody UpdateTicketRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Ticket updated", ticketService.update(id, request)));
    }

    @PutMapping("/{id}/assign")
    public ResponseEntity<ApiResponse<TicketDto>> assign(
            @PathVariable UUID id, @RequestParam UUID agentId) {
        return ResponseEntity.ok(ApiResponse.ok("Ticket assigned", ticketService.assign(id, agentId)));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<ApiResponse<TicketDto>> updateStatus(
            @PathVariable UUID id, @RequestParam TicketStatus status) {
        return ResponseEntity.ok(ApiResponse.ok("Status updated", ticketService.updateStatus(id, status)));
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<ApiResponse<TicketDto>> addComment(
            @PathVariable UUID id,
            @Valid @RequestBody AddCommentRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.ok("Comment added",
                ticketService.addComment(id, request, userDetails.getUsername())));
    }

    @PutMapping("/{id}/escalate")
    public ResponseEntity<ApiResponse<Void>> escalate(@PathVariable UUID id) {
        ticketService.escalate(id);
        return ResponseEntity.ok(ApiResponse.ok("Ticket escalated", null));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStats() {
        return ResponseEntity.ok(ApiResponse.ok(ticketService.getStats()));
    }

    @PostMapping("/{id}/conversations/{conversationId}")
    public ResponseEntity<ApiResponse<TicketDto>> linkConversation(
            @PathVariable UUID id, @PathVariable UUID conversationId) {
        return ResponseEntity.ok(ApiResponse.ok("Conversation linked",
                ticketService.linkConversation(id, conversationId)));
    }

    @DeleteMapping("/{id}/conversations/{conversationId}")
    public ResponseEntity<ApiResponse<TicketDto>> unlinkConversation(
            @PathVariable UUID id, @PathVariable UUID conversationId) {
        return ResponseEntity.ok(ApiResponse.ok("Conversation unlinked",
                ticketService.unlinkConversation(id, conversationId)));
    }
}
