package com.contactcenter.controller;

import com.contactcenter.dto.MessageResponse;
import com.contactcenter.dto.SendMessageRequest;
import com.contactcenter.service.MessageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
@CrossOrigin(maxAge = 3600)
public class MessageController {
    private final MessageService messageService;

    /**
     * Send a message
     * POST /api/messages
     */
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<MessageResponse> sendMessage(@Valid @RequestBody SendMessageRequest request) {
        MessageResponse response = messageService.sendMessage(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Get messages by ticket (paginated)
     * GET /api/messages/ticket/{ticketId}
     */
    @GetMapping("/ticket/{ticketId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Page<MessageResponse>> getMessagesByTicket(
            @PathVariable Long ticketId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<MessageResponse> messages = messageService.getMessagesByTicket(ticketId, page, size);
        return ResponseEntity.ok(messages);
    }

    /**
     * Get full conversation history (chronological)
     * GET /api/messages/ticket/{ticketId}/history
     */
    @GetMapping("/ticket/{ticketId}/history")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<MessageResponse>> getConversationHistory(@PathVariable Long ticketId) {
        List<MessageResponse> history = messageService.getConversationHistory(ticketId);
        return ResponseEntity.ok(history);
    }
}
