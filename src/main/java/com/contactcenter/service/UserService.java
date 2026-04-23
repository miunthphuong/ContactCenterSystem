package com.contactcenter.service;

import com.contactcenter.dto.AuthResponse;
import com.contactcenter.dto.ChangePasswordRequest;
import com.contactcenter.dto.UpdateUserRequest;
import com.contactcenter.entity.User;
import com.contactcenter.entity.UserRole;
import com.contactcenter.entity.UserStatus;
import com.contactcenter.exception.ApiException;
import com.contactcenter.exception.ResourceNotFoundException;
import com.contactcenter.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * User management service for handling user operations
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    /**
     * Get user by ID
     */
    @Transactional(readOnly = true)
    public User getUserById(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
    }

    /**
     * Get user by username
     */
    @Transactional(readOnly = true)
    public User getUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", username));
    }

    /**
     * Get all active agents
     */
    @Transactional(readOnly = true)
    public List<User> getAllActiveAgents() {
        return userRepository.findAllByRoleAndActive(UserRole.AGENT);
    }

    /**
     * Get all active users by role
     */
    @Transactional(readOnly = true)
    public List<User> getAllByRoleAndActive(UserRole role) {
        return userRepository.findAllByRoleAndActive(role);
    }

    /**
     * Update user profile
     */
    @Transactional
    public User updateUserProfile(Long userId, UpdateUserRequest request) {
        log.info("Updating user profile for user ID: {}", userId);

        User user = getUserById(userId);

        if (request.getFirstName() != null && !request.getFirstName().isEmpty()) {
            user.setFirstName(request.getFirstName());
        }

        if (request.getLastName() != null && !request.getLastName().isEmpty()) {
            user.setLastName(request.getLastName());
        }

        if (request.getPhone() != null && !request.getPhone().isEmpty()) {
            user.setPhone(request.getPhone());
        }

        if (request.getEmail() != null && !request.getEmail().isEmpty()) {
            // Check if email is not already in use
            if (!request.getEmail().equals(user.getEmail()) && 
                userRepository.existsByEmail(request.getEmail())) {
                throw new ApiException("Email already in use", "EMAIL_EXISTS", 409);
            }
            user.setEmail(request.getEmail());
        }

        User updatedUser = userRepository.save(user);
        log.info("User profile updated successfully for user: {}", user.getUsername());

        return updatedUser;
    }

    /**
     * Change user password
     */
    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        log.info("Changing password for user ID: {}", userId);

        if (!request.isNewPasswordMatching()) {
            throw new ApiException("Passwords do not match", "PASSWORD_MISMATCH", 400);
        }

        User user = getUserById(userId);

        // Verify current password
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            log.warn("Incorrect current password for user: {}", user.getUsername());
            throw new ApiException("Current password is incorrect", "INVALID_PASSWORD", 401);
        }

        // Update password
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        log.info("Password changed successfully for user: {}", user.getUsername());
    }

    /**
     * Change user status
     */
    @Transactional
    public User changeUserStatus(Long userId, UserStatus status) {
        log.info("Changing user status to {} for user ID: {}", status, userId);

        User user = getUserById(userId);
        user.setStatus(status);

        User updatedUser = userRepository.save(user);
        log.info("User status changed successfully for user: {} to {}", user.getUsername(), status);

        return updatedUser;
    }

    /**
     * Lock user account
     */
    @Transactional
    public User lockUserAccount(Long userId) {
        log.info("Locking user account for user ID: {}", userId);

        User user = getUserById(userId);
        user.setAccountNonLocked(false);

        return userRepository.save(user);
    }

    /**
     * Unlock user account
     */
    @Transactional
    public User unlockUserAccount(Long userId) {
        log.info("Unlocking user account for user ID: {}", userId);

        User user = getUserById(userId);
        user.setAccountNonLocked(true);

        return userRepository.save(user);
    }

    /**
     * Change user role
     */
    @Transactional
    public User changeUserRole(Long userId, UserRole newRole) {
        log.info("Changing user role to {} for user ID: {}", newRole, userId);

        User user = getUserById(userId);
        user.setRole(newRole);

        return userRepository.save(user);
    }

    /**
     * Get current authenticated user
     */
    @Transactional(readOnly = true)
    public User getCurrentUser() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ApiException("No authenticated user found", "NO_AUTH_USER", 401);
        }

        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", username));
    }

    /**
     * Count active users by role
     */
    @Transactional(readOnly = true)
    public long countActiveByRole(UserRole role) {
        return userRepository.countActiveByRole(role);
    }

    /**
     * Delete user
     */
    @Transactional
    public void deleteUser(Long userId) {
        log.info("Deleting user ID: {}", userId);

        User user = getUserById(userId);
        user.setStatus(UserStatus.DELETED);
        userRepository.save(user);

        log.info("User deleted successfully: {}", user.getUsername());
    }

    /**
     * Build user response DTO
     */
    public AuthResponse.UserDto buildUserDto(User user) {
        return AuthResponse.UserDto.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .role(user.getRole().name())
                .phone(user.getPhone())
                .status(user.getStatus().name())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
