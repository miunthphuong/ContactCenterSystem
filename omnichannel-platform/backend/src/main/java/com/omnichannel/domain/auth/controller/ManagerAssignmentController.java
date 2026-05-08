package com.omnichannel.domain.auth.controller;

import com.omnichannel.domain.auth.dto.AssignManagerRequest;
import com.omnichannel.domain.auth.dto.ManagerAssignmentDto;
import com.omnichannel.domain.auth.service.AgentManagerAssignmentService;
import com.omnichannel.domain.auth.service.MarketerManagerAssignmentService;
import com.omnichannel.shared.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/manager-assignments")
@RequiredArgsConstructor
public class ManagerAssignmentController {

    private final AgentManagerAssignmentService agentManagerAssignmentService;
    private final MarketerManagerAssignmentService marketerManagerAssignmentService;

    // ── Agent Manager Assignments ──────────────────────────────────────────

    @PostMapping("/agents/{agentId}/manager")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'UPDATE')")
    public ResponseEntity<ApiResponse<ManagerAssignmentDto>> assignAgentManager(
            @PathVariable UUID agentId,
            @RequestBody AssignManagerRequest request) {
        ManagerAssignmentDto result = agentManagerAssignmentService.assignManager(agentId, request);
        return ResponseEntity.ok(ApiResponse.ok("Agent manager assigned", result));
    }

    @GetMapping("/agents/{agentId}/manager-history")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'VIEW')")
    public ResponseEntity<ApiResponse<List<ManagerAssignmentDto>>> getAgentManagerHistory(
            @PathVariable UUID agentId) {
        List<ManagerAssignmentDto> history = agentManagerAssignmentService.getAssignmentHistory(agentId);
        return ResponseEntity.ok(ApiResponse.ok(history));
    }

    @GetMapping("/agents/{agentId}/manager-current")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'VIEW')")
    public ResponseEntity<ApiResponse<ManagerAssignmentDto>> getAgentCurrentManager(
            @PathVariable UUID agentId) {
        ManagerAssignmentDto current = agentManagerAssignmentService.getCurrentAssignment(agentId);
        return ResponseEntity.ok(ApiResponse.ok(current));
    }

    // ── Marketer Manager Assignments ────────────────────────────────────────

    @PostMapping("/marketers/{marketerId}/manager")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'UPDATE')")
    public ResponseEntity<ApiResponse<ManagerAssignmentDto>> assignMarketerManager(
            @PathVariable UUID marketerId,
            @RequestBody AssignManagerRequest request) {
        ManagerAssignmentDto result = marketerManagerAssignmentService.assignManager(marketerId, request);
        return ResponseEntity.ok(ApiResponse.ok("Marketer manager assigned", result));
    }

    @GetMapping("/marketers/{marketerId}/manager-history")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'VIEW')")
    public ResponseEntity<ApiResponse<List<ManagerAssignmentDto>>> getMarketerManagerHistory(
            @PathVariable UUID marketerId) {
        List<ManagerAssignmentDto> history = marketerManagerAssignmentService.getAssignmentHistory(marketerId);
        return ResponseEntity.ok(ApiResponse.ok(history));
    }

    @GetMapping("/marketers/{marketerId}/manager-current")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'VIEW')")
    public ResponseEntity<ApiResponse<ManagerAssignmentDto>> getMarketerCurrentManager(
            @PathVariable UUID marketerId) {
        ManagerAssignmentDto current = marketerManagerAssignmentService.getCurrentAssignment(marketerId);
        return ResponseEntity.ok(ApiResponse.ok(current));
    }
}
