package com.omnichannel.domain.auth.controller;

import com.omnichannel.domain.auth.dto.*;
import com.omnichannel.domain.auth.entity.Role;
import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.auth.entity.UserStatus;
import com.omnichannel.domain.auth.repository.AgentManagerAssignmentRepository;
import com.omnichannel.domain.auth.repository.MarketerManagerAssignmentRepository;
import com.omnichannel.domain.auth.repository.UserRepository;
import com.omnichannel.domain.auth.service.AuthService;
import com.omnichannel.domain.auth.service.RolePermissionService;
import com.omnichannel.domain.auth.service.UserHistoryService;
import com.omnichannel.shared.dto.ApiResponse;
import com.omnichannel.shared.dto.PageResponse;
import com.omnichannel.shared.exception.BusinessException;
import com.omnichannel.shared.exception.ResourceNotFoundException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;
    private final RolePermissionService rolePermissionService;
    private final AgentManagerAssignmentRepository agentManagerAssignmentRepository;
    private final MarketerManagerAssignmentRepository marketerManagerAssignmentRepository;
    private final UserHistoryService userHistoryService;
    private final com.omnichannel.domain.auth.service.UserPageAccessService userPageAccessService;

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.ok("Login successful", response));
    }

    @PostMapping("/register")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'CREATE')")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody RegisterRequest request) {
        User currentUser = (User) userDetails;
        // Managers can only create staff of their own type
        if (currentUser.getRole() == Role.AGENT_MANAGER && request.role() != Role.AGENT) {
            throw new BusinessException("Agent Managers can only create Agents");
        }
        if (currentUser.getRole() == Role.MARKETING_MANAGER && request.role() != Role.MARKETER) {
            throw new BusinessException("Marketing Managers can only create Marketers");
        }
        AuthResponse response = authService.register(request);
        return ResponseEntity.ok(ApiResponse.ok("User registered successfully", response));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthResponse>> refreshToken(@RequestParam String refreshToken) {
        AuthResponse response = authService.refreshToken(refreshToken);
        return ResponseEntity.ok(ApiResponse.ok("Token refreshed", response));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserDto>> getCurrentUser(@AuthenticationPrincipal UserDetails userDetails) {
        UserDto userDto = authService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.ok(userDto));
    }

    @PutMapping("/profile")
    public ResponseEntity<ApiResponse<Void>> updateProfile(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestBody UpdateProfileRequest request) {
        authService.updateProfile(userDetails.getUsername(), request);
        return ResponseEntity.ok(ApiResponse.ok("Profile updated successfully", null));
    }

    @PutMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(userDetails.getUsername(), request.oldPassword(), request.newPassword());
        return ResponseEntity.ok(ApiResponse.ok("Password changed successfully", null));
    }

    @GetMapping("/users")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'VIEW')")
    public ResponseEntity<ApiResponse<PageResponse<UserDto>>> listUsers(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) Role role,
            Pageable pageable) {
        User currentUser = (User) userDetails;
        Page<User> userPage;
        
        // If manager, show only their active staff
        if (currentUser.getRole() == Role.AGENT_MANAGER) {
            var activeAgentIds = agentManagerAssignmentRepository
                .findActiveAgentsByManagerId(currentUser.getId()).stream()
                .map(a -> a.getAgentId()).toList();
            userPage = userRepository.findAllByIdInAndDeletedFalse(activeAgentIds, pageable);
        } else if (currentUser.getRole() == Role.MARKETING_MANAGER) {
            var activeMarketerIds = marketerManagerAssignmentRepository
                .findActiveMarketersByManagerId(currentUser.getId()).stream()
                .map(a -> a.getMarketerId()).toList();
            userPage = userRepository.findAllByIdInAndDeletedFalse(activeMarketerIds, pageable);
        } else {
            // System admin and others see all users
            userPage = (role != null
                    ? userRepository.findAllByRoleAndDeletedFalse(role, pageable)
                    : userRepository.findAllByDeletedFalse(pageable));
        }
        
        Page<UserDto> page = userPage.map(user -> new UserDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAvatar(),
                user.getRole(),
                user.getStatus(),
                user.getDepartment(),
                user.getLastLoginAt(),
                user.getCreatedAt(),
                user.getEmployeeId()
        ));
        return ResponseEntity.ok(ApiResponse.ok(PageResponse.from(page)));
    }

    @PutMapping("/users/{id}/status")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'UPDATE')")
    public ResponseEntity<ApiResponse<Void>> updateUserStatus(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable UUID id,
            @RequestParam UserStatus status) {
        User currentUser = (User) userDetails;
        User targetUser = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        
        // Check if manager can update this user
        if (currentUser.getRole() == Role.AGENT_MANAGER && targetUser.getRole() == Role.AGENT) {
            var assignment = agentManagerAssignmentRepository.findCurrentAssignmentByAgentId(id);
            if (assignment.isEmpty() || !assignment.get().getManagerId().equals(currentUser.getId())) {
                throw new BusinessException("You can only update agents under your management");
            }
        } else if (currentUser.getRole() == Role.MARKETING_MANAGER && targetUser.getRole() == Role.MARKETER) {
            var assignment = marketerManagerAssignmentRepository.findCurrentAssignmentByMarketerId(id);
            if (assignment.isEmpty() || !assignment.get().getManagerId().equals(currentUser.getId())) {
                throw new BusinessException("You can only update marketers under your management");
            }
        } else if (currentUser.getRole() != Role.SYSTEM_ADMIN) {
            throw new BusinessException("You do not have permission to update this user");
        }
        
        UserStatus previousStatus = targetUser.getStatus();
        targetUser.setStatus(status);
        userRepository.save(targetUser);
        userHistoryService.recordStatusChange(targetUser, previousStatus, status);
        return ResponseEntity.ok(ApiResponse.ok("User status updated", null));
    }

    @PutMapping("/users/{id}/role")
    @PreAuthorize("@authorizationService.canManageRole(authentication, #role.name())")
    public ResponseEntity<ApiResponse<Void>> updateUserRole(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable UUID id,
            @RequestParam Role role) {
        User currentUser = (User) userDetails;
        User targetUser = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        
        // Check if manager can update this user
        if (currentUser.getRole() == Role.AGENT_MANAGER && targetUser.getRole() == Role.AGENT) {
            var assignment = agentManagerAssignmentRepository.findCurrentAssignmentByAgentId(id);
            if (assignment.isEmpty() || !assignment.get().getManagerId().equals(currentUser.getId())) {
                throw new BusinessException("You can only update agents under your management");
            }
        } else if (currentUser.getRole() == Role.MARKETING_MANAGER && targetUser.getRole() == Role.MARKETER) {
            var assignment = marketerManagerAssignmentRepository.findCurrentAssignmentByMarketerId(id);
            if (assignment.isEmpty() || !assignment.get().getManagerId().equals(currentUser.getId())) {
                throw new BusinessException("You can only update marketers under your management");
            }
        } else if (currentUser.getRole() != Role.SYSTEM_ADMIN) {
            throw new BusinessException("You do not have permission to update this user");
        }
        
        Role previousRole = targetUser.getRole();
        targetUser.setRole(role);
        userRepository.save(targetUser);
        userHistoryService.recordRoleChange(targetUser, previousRole, role);
        return ResponseEntity.ok(ApiResponse.ok("User role updated", null));
    }

    @GetMapping("/users/{id}/history")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'VIEW')")
    public ResponseEntity<ApiResponse<java.util.List<UserHistoryItemDto>>> getUserHistory(
            @PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(userHistoryService.getUserHistory(id)));
    }

    @GetMapping("/permissions")
    @PreAuthorize("@authorizationService.can(authentication, 'ROLE_MANAGEMENT', 'VIEW')")
    public ResponseEntity<ApiResponse<java.util.List<RolePermissionDto>>> getRolePermissions() {
        return ResponseEntity.ok(ApiResponse.ok(rolePermissionService.getAllRolePermissions()));
    }

    @PutMapping("/permissions/{role}")
    @PreAuthorize("@authorizationService.canManageRole(authentication, #role.name())")
    public ResponseEntity<ApiResponse<RolePermissionDto>> updateRolePermissions(
            @PathVariable Role role,
            @Valid @RequestBody UpdateRolePermissionsRequest request) {
        RolePermissionDto updated = rolePermissionService.updateRolePermissions(role, request);
        return ResponseEntity.ok(ApiResponse.ok("Role permissions updated", updated));
    }

    // ── User page-access overrides ──────────────────────────────────────────

    @GetMapping("/users/{id}/page-access")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'VIEW')")
    public ResponseEntity<ApiResponse<com.omnichannel.domain.auth.dto.UserPageAccessDto>> getUserPageAccess(
            @PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(userPageAccessService.getUserPageAccess(id)));
    }

    @PutMapping("/users/{id}/page-access")
    @PreAuthorize("@authorizationService.can(authentication, 'ROLE_MANAGEMENT', 'UPDATE')")
    public ResponseEntity<ApiResponse<com.omnichannel.domain.auth.dto.UserPageAccessDto>> updateUserPageAccess(
            @PathVariable UUID id,
            @RequestBody com.omnichannel.domain.auth.dto.UpdateUserPageAccessRequest request) {
        userRepository.findById(id)
                .orElseThrow(() -> new com.omnichannel.shared.exception.ResourceNotFoundException("User not found: " + id));
        return ResponseEntity.ok(ApiResponse.ok("User page access updated",
                userPageAccessService.updateUserPageAccess(id, request)));
    }

    @DeleteMapping("/users/{id}/page-access")
    @PreAuthorize("@authorizationService.can(authentication, 'ROLE_MANAGEMENT', 'UPDATE')")
    public ResponseEntity<ApiResponse<Void>> clearUserPageAccess(@PathVariable UUID id) {
        userPageAccessService.clearUserPageAccess(id);
        return ResponseEntity.ok(ApiResponse.ok("User page access override removed", null));
    }
}
