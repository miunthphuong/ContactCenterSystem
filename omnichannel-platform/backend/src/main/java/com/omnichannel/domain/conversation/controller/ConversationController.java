package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.conversation.dto.*;
import com.omnichannel.domain.conversation.entity.ConversationStatus;
import com.omnichannel.domain.conversation.service.AgentRoutingService;
import com.omnichannel.domain.conversation.service.ConversationAttachmentService;
import com.omnichannel.domain.conversation.service.ConversationService;
import com.omnichannel.shared.dto.ApiResponse;
import com.omnichannel.shared.dto.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/v1/conversations")
@RequiredArgsConstructor
public class ConversationController {

    private final ConversationService conversationService;
    private final ConversationAttachmentService conversationAttachmentService;
    private final AgentRoutingService agentRoutingService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<ConversationDto>>> getAll(
            @RequestParam(required = false) ConversationStatus status,
            @RequestParam(required = false) String channelType,
            @AuthenticationPrincipal UserDetails userDetails,
            Pageable pageable) {
        User currentUser = (User) userDetails;
        return ResponseEntity.ok(ApiResponse.ok(conversationService.getForUser(currentUser, status, channelType, pageable)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ConversationDto>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(conversationService.getById(id)));
    }

    @GetMapping("/{id}/messages")
    public ResponseEntity<ApiResponse<PageResponse<MessageDto>>> getMessages(
            @PathVariable UUID id,
            Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(conversationService.getMessages(id, pageable)));
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<ApiResponse<PageResponse<ConversationDto>>> getByCustomer(
            @PathVariable UUID customerId, Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(conversationService.getByCustomer(customerId, pageable)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ConversationDto>> create(
            @Valid @RequestBody CreateConversationRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Conversation created", conversationService.create(request)));
    }

    @PostMapping("/{id}/messages")
    public ResponseEntity<ApiResponse<MessageDto>> sendMessage(
            @PathVariable UUID id,
            @Valid @RequestBody SendMessageRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        SendMessageRequest req = new SendMessageRequest(
                id,
                request.messageType(),
                request.content(),
                request.fileUrl(),
                request.fileName(),
                request.fileSize()
        );
        return ResponseEntity.ok(ApiResponse.ok("Message sent", conversationService.sendMessage(req, userDetails.getUsername())));
    }

    @PostMapping("/attachments")
    public ResponseEntity<ApiResponse<List<AttachmentUploadResponse>>> uploadAttachment(
            @RequestParam("files") List<MultipartFile> files) {
        return ResponseEntity.ok(ApiResponse.ok("Attachment uploaded", conversationAttachmentService.upload(files)));
    }

    @GetMapping("/attachments/{objectKey}")
    public ResponseEntity<InputStreamResource> getAttachment(@PathVariable String objectKey) {
        return conversationAttachmentService.download(objectKey);
    }

    @PutMapping("/{id}/assign")
    public ResponseEntity<ApiResponse<ConversationDto>> assignAgent(
            @PathVariable UUID id,
            @Valid @RequestBody AssignAgentRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        User assignedBy = (User) userDetails;
        ConversationDto dto = agentRoutingService.manualReassign(id, request.agentId(), assignedBy);
        return ResponseEntity.ok(ApiResponse.ok("Agent assigned", dto));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<ApiResponse<ConversationDto>> updateStatus(
            @PathVariable UUID id, @RequestParam ConversationStatus status) {
        return ResponseEntity.ok(ApiResponse.ok("Status updated", conversationService.updateStatus(id, status)));
    }

    @PutMapping("/{id}/messages/read")
    public ResponseEntity<ApiResponse<Void>> markAsRead(@PathVariable UUID id) {
        conversationService.markAsRead(id);
        return ResponseEntity.ok(ApiResponse.ok("Messages marked as read", null));
    }

    @PutMapping("/{id}/toggle-pin")
    public ResponseEntity<ApiResponse<Void>> togglePin(@PathVariable UUID id) {
        conversationService.togglePin(id);
        return ResponseEntity.ok(ApiResponse.ok("Pin status toggled", null));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteConversation(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserDetails userDetails) {
        User currentUser = (User) userDetails;
        conversationService.deleteConversation(id, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Conversation deleted", null));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStats() {
        return ResponseEntity.ok(ApiResponse.ok(conversationService.getStats()));
    }
}
