package com.omnichannel.domain.auth.controller;

import com.omnichannel.domain.auth.dto.*;
import com.omnichannel.domain.auth.entity.Role;
import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.auth.entity.UserStatus;
import com.omnichannel.domain.auth.repository.UserRepository;
import com.omnichannel.domain.auth.service.AuthService;
import com.omnichannel.domain.auth.service.RolePermissionService;
import com.omnichannel.shared.dto.ApiResponse;
import com.omnichannel.shared.dto.PageResponse;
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

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.ok("Login successful", response));
    }

    @PostMapping("/register")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'CREATE')")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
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
    public ResponseEntity<ApiResponse<PageResponse<UserDto>>> listUsers(Pageable pageable) {
        Page<UserDto> page = userRepository.findAllByDeletedFalse(pageable)
                .map(user -> new UserDto(
                        user.getId(),
                        user.getFullName(),
                        user.getEmail(),
                        user.getPhone(),
                        user.getAvatar(),
                        user.getRole(),
                        user.getStatus(),
                        user.getDepartment(),
                        user.getLastLoginAt(),
                        user.getCreatedAt()
                ));
        return ResponseEntity.ok(ApiResponse.ok(PageResponse.from(page)));
    }

    @PutMapping("/users/{id}/status")
    @PreAuthorize("@authorizationService.can(authentication, 'USER_MANAGEMENT', 'UPDATE')")
    public ResponseEntity<ApiResponse<Void>> updateUserStatus(
            @PathVariable UUID id,
            @RequestParam UserStatus status) {
        userRepository.findById(id).ifPresent(user -> {
            user.setStatus(status);
            userRepository.save(user);
        });
        return ResponseEntity.ok(ApiResponse.ok("User status updated", null));
    }

    @PutMapping("/users/{id}/role")
    @PreAuthorize("@authorizationService.canManageRole(authentication, #role.name())")
    public ResponseEntity<ApiResponse<Void>> updateUserRole(
            @PathVariable UUID id,
            @RequestParam Role role) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        user.setRole(role);
        userRepository.save(user);
        return ResponseEntity.ok(ApiResponse.ok("User role updated", null));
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
}
