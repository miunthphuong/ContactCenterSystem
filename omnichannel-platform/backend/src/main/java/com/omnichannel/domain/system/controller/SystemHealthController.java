package com.omnichannel.domain.system.controller;

import com.omnichannel.domain.system.dto.SystemHealthDto;
import com.omnichannel.domain.system.dto.SystemIssueDto;
import com.omnichannel.domain.system.service.SystemHealthService;
import com.omnichannel.shared.dto.ApiResponse;
import com.omnichannel.shared.dto.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/system")
@RequiredArgsConstructor
@PreAuthorize("@authorizationService.can(authentication, 'SYSTEM_HEALTH', 'VIEW')")
public class SystemHealthController {

    private final SystemHealthService systemHealthService;

    /**
     * Get comprehensive system health report
     */
    @GetMapping("/health")
    public ResponseEntity<ApiResponse<SystemHealthDto>> getSystemHealth() {
        return ResponseEntity.ok(ApiResponse.ok(systemHealthService.getSystemHealth()));
    }

    /**
     * Get issues for a specific component (CHANNEL, DATABASE, QUEUE, etc.)
     */
    @GetMapping("/issues/component/{component}")
    public ResponseEntity<ApiResponse<List<SystemIssueDto>>> getIssuesByComponent(@PathVariable String component) {
        return ResponseEntity.ok(ApiResponse.ok(systemHealthService.getIssuesByComponent(component)));
    }

    /**
     * Mark an issue as resolved
     */
    @PutMapping("/issues/{id}/resolve")
    @PreAuthorize("@authorizationService.can(authentication, 'SYSTEM_HEALTH', 'UPDATE')")
    public ResponseEntity<ApiResponse<Void>> resolveIssue(@PathVariable UUID id) {
        systemHealthService.resolveIssue(id);
        return ResponseEntity.ok(ApiResponse.ok("Issue resolved", null));
    }

    /**
     * Health check endpoint (no authentication required)
     */
    @GetMapping("/ping")
    @PreAuthorize("permitAll()")
    public ResponseEntity<ApiResponse<String>> ping() {
        return ResponseEntity.ok(ApiResponse.ok("System is running"));
    }
}
