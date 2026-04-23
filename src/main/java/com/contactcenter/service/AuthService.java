package com.contactcenter.service;

import com.contactcenter.config.JwtTokenProvider;
import com.contactcenter.dto.AuthResponse;
import com.contactcenter.dto.LoginRequest;
import com.contactcenter.dto.RegisterRequest;
import com.contactcenter.dto.TokenRefreshRequest;
import com.contactcenter.entity.User;
import com.contactcenter.entity.UserRole;
import com.contactcenter.entity.UserStatus;
import com.contactcenter.exception.ApiException;
import com.contactcenter.exception.ResourceNotFoundException;
import com.contactcenter.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Authentication service for handling login, registration, and token management
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    /**
     * Authenticate user and return JWT tokens
     */
    @Transactional
    public AuthResponse login(LoginRequest request) {
        log.info("Login attempt for user: {}", request.getUsername());

        try {
            // Authenticate user
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.getUsername(),
                            request.getPassword()
                    )
            );

            SecurityContextHolder.getContext().setAuthentication(authentication);

            // Get user
            User user = userRepository.findByUsername(request.getUsername())
                    .orElseThrow(() -> new ResourceNotFoundException("User", "username", request.getUsername()));

            // Update last login
            user.setLastLoginAt(LocalDateTime.now().toString());
            userRepository.save(user);

            // Generate tokens
            String accessToken = jwtTokenProvider.generateAccessToken(authentication);
            String refreshToken = jwtTokenProvider.generateRefreshToken(user.getUsername());

            log.info("User logged in successfully: {}", user.getUsername());

            return buildAuthResponse(user, accessToken, refreshToken);

        } catch (BadCredentialsException e) {
            log.error("Invalid credentials for user: {}", request.getUsername());
            throw new ApiException("Invalid username or password", "INVALID_CREDENTIALS", 401);
        } catch (Exception e) {
            log.error("Login failed for user: {} - {}", request.getUsername(), e.getMessage());
            throw new ApiException("Authentication failed: " + e.getMessage(), "AUTH_FAILED", 401);
        }
    }

    /**
     * Register new user
     */
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        log.info("Registration attempt for username: {}", request.getUsername());

        // Validate passwords match
        if (!request.isPasswordMatching()) {
            throw new ApiException("Passwords do not match", "PASSWORD_MISMATCH", 400);
        }

        // Check if user exists
        if (userRepository.existsByUsername(request.getUsername())) {
            log.warn("Username already exists: {}", request.getUsername());
            throw new ApiException("Username already exists", "USERNAME_EXISTS", 409);
        }

        if (userRepository.existsByEmail(request.getEmail())) {
            log.warn("Email already exists: {}", request.getEmail());
            throw new ApiException("Email already exists", "EMAIL_EXISTS", 409);
        }

        // Create new user
        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .phone(request.getPhone())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(UserRole.AGENT)  // Default role for new users
                .status(UserStatus.ACTIVE)
                .accountNonExpired(true)
                .accountNonLocked(true)
                .credentialsNonExpired(true)
                .enabled(true)
                .build();

        User savedUser = userRepository.save(user);
        log.info("New user registered successfully: {}", savedUser.getUsername());

        // Generate tokens
        String accessToken = jwtTokenProvider.generateAccessToken(savedUser.getUsername());
        String refreshToken = jwtTokenProvider.generateRefreshToken(savedUser.getUsername());

        return buildAuthResponse(savedUser, accessToken, refreshToken);
    }

    /**
     * Refresh access token using refresh token
     */
    public AuthResponse refreshToken(TokenRefreshRequest request) {
        log.info("Token refresh request received");

        try {
            if (!jwtTokenProvider.validateToken(request.getRefreshToken())) {
                throw new ApiException("Invalid or expired refresh token", "INVALID_REFRESH_TOKEN", 401);
            }

            String username = jwtTokenProvider.getUsernameFromToken(request.getRefreshToken());
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new ResourceNotFoundException("User", "username", username));

            String newAccessToken = jwtTokenProvider.generateAccessToken(username);
            String newRefreshToken = jwtTokenProvider.generateRefreshToken(username);

            log.info("Token refreshed successfully for user: {}", username);

            return buildAuthResponse(user, newAccessToken, newRefreshToken);

        } catch (Exception e) {
            log.error("Token refresh failed: {}", e.getMessage());
            throw new ApiException("Token refresh failed: " + e.getMessage(), "REFRESH_FAILED", 401);
        }
    }

    /**
     * Get current authenticated user
     */
    @Transactional(readOnly = true)
    public User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ApiException("No authenticated user found", "NO_AUTH_USER", 401);
        }

        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", username));
    }

    /**
     * Logout user (invalidate token on client side)
     */
    public void logout() {
        SecurityContextHolder.clearContext();
        log.info("User logged out successfully");
    }

    /**
     * Build authentication response with user data and tokens
     */
    private AuthResponse buildAuthResponse(User user, String accessToken, String refreshToken) {
        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresIn(86400L)  // 24 hours in seconds
                .user(AuthResponse.UserDto.builder()
                        .id(user.getId())
                        .username(user.getUsername())
                        .email(user.getEmail())
                        .firstName(user.getFirstName())
                        .lastName(user.getLastName())
                        .role(user.getRole().name())
                        .phone(user.getPhone())
                        .status(user.getStatus().name())
                        .createdAt(user.getCreatedAt())
                        .build())
                .build();
    }
}
