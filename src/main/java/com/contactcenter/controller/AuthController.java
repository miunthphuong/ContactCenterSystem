package com.contactcenter.controller;

import com.contactcenter.dto.*;
import com.contactcenter.service.AuthService;
import com.contactcenter.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * Authentication Controller for handling login, registration, and token operations
 */
@Slf4j
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin(maxAge = 3600)
public class AuthController {

    private final AuthService authService;
    private final UserService userService;

    /**
     * Login endpoint
     * POST /api/auth/login
     */
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        log.info("Login request received for user: {}", request.getUsername());
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    /**
     * Registration endpoint
     * POST /api/auth/register
     */
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        log.info("Registration request received for username: {}", request.getUsername());
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Refresh access token endpoint
     * POST /api/auth/refresh
     */
    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refreshToken(@Valid @RequestBody TokenRefreshRequest request) {
        log.info("Token refresh request received");
        AuthResponse response = authService.refreshToken(request);
        return ResponseEntity.ok(response);
    }

    /**
     * Logout endpoint
     * POST /api/auth/logout
     */
    @PostMapping("/logout")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> logout() {
        log.info("Logout request received");
        authService.logout();
        return ResponseEntity.ok(new ApiMessage("User logged out successfully"));
    }

    /**
     * Get current user endpoint
     * GET /api/auth/me
     */
    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<AuthResponse.UserDto> getCurrentUser() {
        log.info("Get current user request received");
        var user = authService.getCurrentUser();
        
        AuthResponse.UserDto userDto = userService.buildUserDto(user);
        return ResponseEntity.ok(userDto);
    }

    /**
     * Update user profile endpoint
     * PUT /api/auth/profile
     */
    @PutMapping("/profile")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<AuthResponse.UserDto> updateProfile(@Valid @RequestBody UpdateUserRequest request) {
        log.info("Update profile request received");
        var currentUser = authService.getCurrentUser();
        var updatedUser = userService.updateUserProfile(currentUser.getId(), request);
        
        AuthResponse.UserDto userDto = userService.buildUserDto(updatedUser);
        return ResponseEntity.ok(userDto);
    }

    /**
     * Change password endpoint
     * POST /api/auth/change-password
     */
    @PostMapping("/change-password")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        log.info("Change password request received");
        var currentUser = authService.getCurrentUser();
        userService.changePassword(currentUser.getId(), request);
        
        return ResponseEntity.ok(new ApiMessage("Password changed successfully"));
    }

    /**
     * Health check endpoint (public)
     * GET /api/auth/health
     */
    @GetMapping("/health")
    public ResponseEntity<ApiMessage> health() {
        return ResponseEntity.ok(new ApiMessage("Auth service is healthy"));
    }

    /**
     * Simple message response wrapper
     */
    public static class ApiMessage {
        public String message;

        public ApiMessage(String message) {
            this.message = message;
        }

        public String getMessage() {
            return message;
        }

        public void setMessage(String message) {
            this.message = message;
        }
    }
}
