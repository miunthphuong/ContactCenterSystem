package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.auth.entity.Role;
import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.conversation.dto.ConversationDto;
import com.omnichannel.domain.conversation.dto.RoutingSettingsDto;
import com.omnichannel.domain.conversation.dto.UpdateRoutingSettingsRequest;
import com.omnichannel.domain.conversation.entity.RoutingSettings;
import com.omnichannel.domain.conversation.service.AgentRoutingService;
import com.omnichannel.shared.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/v1/routing")
@RequiredArgsConstructor
public class RoutingSettingsController {

    private final AgentRoutingService agentRoutingService;

    /** GET current routing configuration. Managers and admins only. */
    @GetMapping("/settings")
    @PreAuthorize("@authorizationService.can(authentication, 'SETTINGS', 'VIEW')")
    public ResponseEntity<ApiResponse<RoutingSettingsDto>> getSettings() {
        RoutingSettings s = agentRoutingService.getSettings();
        return ResponseEntity.ok(ApiResponse.ok(toDto(s)));
    }

    /** PUT to update routing type and enable/disable flag. Managers and admins only. */
    @PutMapping("/settings")
    @PreAuthorize("@authorizationService.can(authentication, 'SETTINGS', 'UPDATE')")
    public ResponseEntity<ApiResponse<RoutingSettingsDto>> updateSettings(
            @Valid @RequestBody UpdateRoutingSettingsRequest request) {
        RoutingSettings s = agentRoutingService.updateSettings(request.routingType(), request.enabled());
        return ResponseEntity.ok(ApiResponse.ok("Routing settings updated", toDto(s)));
    }

    /**
     * POST /v1/routing/conversations/{id}/reassign
     * Manager manually reassigns a conversation to a different agent.
     */
    @PostMapping("/conversations/{conversationId}/reassign")
    @PreAuthorize("@authorizationService.can(authentication, 'CONVERSATIONS', 'UPDATE')")
    public ResponseEntity<ApiResponse<ConversationDto>> reassign(
            @PathVariable UUID conversationId,
            @RequestParam UUID agentId,
            @AuthenticationPrincipal UserDetails userDetails) {
        User currentUser = (User) userDetails;
        ConversationDto dto = agentRoutingService.manualReassign(conversationId, agentId, currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Conversation reassigned", dto));
    }

    private RoutingSettingsDto toDto(RoutingSettings s) {
        return new RoutingSettingsDto(
                s.getId(),
                s.getRoutingType(),
                s.isEnabled(),
                s.getLastAssignedAgent() != null ? s.getLastAssignedAgent().getId() : null,
                s.getLastAssignedAgent() != null ? s.getLastAssignedAgent().getFullName() : null
        );
    }
}
