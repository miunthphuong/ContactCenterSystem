package com.omnichannel.domain.auth.service;

import com.omnichannel.domain.auth.dto.UserHistoryItemDto;
import com.omnichannel.domain.auth.entity.*;
import com.omnichannel.domain.auth.repository.AgentManagerAssignmentRepository;
import com.omnichannel.domain.auth.repository.MarketerManagerAssignmentRepository;
import com.omnichannel.domain.auth.repository.UserHistoryEntryRepository;
import com.omnichannel.domain.auth.repository.UserRepository;
import com.omnichannel.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserHistoryService {

    private final UserRepository userRepository;
    private final UserHistoryEntryRepository userHistoryEntryRepository;
    private final AgentManagerAssignmentRepository agentManagerAssignmentRepository;
    private final MarketerManagerAssignmentRepository marketerManagerAssignmentRepository;

    @Transactional
    public void recordInitialState(User user) {
        userHistoryEntryRepository.save(UserHistoryEntry.builder()
                .userId(user.getId())
                .changeType(UserHistoryType.ROLE)
                .newValue(user.getRole().name())
                .build());
        userHistoryEntryRepository.save(UserHistoryEntry.builder()
                .userId(user.getId())
                .changeType(UserHistoryType.STATUS)
                .newValue(user.getStatus().name())
                .build());
    }

    @Transactional
    public void recordRoleChange(User user, Role previousRole, Role newRole) {
        if (previousRole == newRole) {
            return;
        }

        userHistoryEntryRepository.save(UserHistoryEntry.builder()
                .userId(user.getId())
                .changeType(UserHistoryType.ROLE)
                .previousValue(previousRole != null ? previousRole.name() : null)
                .newValue(newRole.name())
                .build());
    }

    @Transactional
    public void recordStatusChange(User user, UserStatus previousStatus, UserStatus newStatus) {
        if (previousStatus == newStatus) {
            return;
        }

        userHistoryEntryRepository.save(UserHistoryEntry.builder()
                .userId(user.getId())
                .changeType(UserHistoryType.STATUS)
                .previousValue(previousStatus != null ? previousStatus.name() : null)
                .newValue(newStatus.name())
                .build());
    }

    @Transactional(readOnly = true)
    public List<UserHistoryItemDto> getUserHistory(UUID userId) {
        userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));

        List<UserHistoryItemDto> items = new ArrayList<>();

        userHistoryEntryRepository.findAllByUserIdAndDeletedFalseOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toDto)
                .forEach(items::add);

        agentManagerAssignmentRepository.findAllByAgentIdAndDeletedFalseOrderByAssignedFromDesc(userId)
                .stream()
                .map(this::toManagerDto)
                .forEach(items::add);

        marketerManagerAssignmentRepository.findAllByMarketerIdAndDeletedFalseOrderByAssignedFromDesc(userId)
                .stream()
                .map(this::toManagerDto)
                .forEach(items::add);

        return items.stream()
                .sorted(Comparator.comparing(UserHistoryItemDto::changedAt).reversed())
                .toList();
    }

    private UserHistoryItemDto toDto(UserHistoryEntry entry) {
        return new UserHistoryItemDto(
                entry.getId(),
                entry.getChangeType().name(),
                entry.getPreviousValue(),
                entry.getNewValue(),
                null,
                entry.getCreatedAt(),
                null,
                entry.getCreatedBy(),
                null,
                false
        );
    }

    private UserHistoryItemDto toManagerDto(AgentManagerAssignment assignment) {
        User manager = userRepository.findById(assignment.getManagerId()).orElse(null);
        return new UserHistoryItemDto(
                assignment.getId(),
                "MANAGER",
                null,
                manager != null ? manager.getFullName() : "Unknown",
                manager != null ? manager.getEmail() : null,
                assignment.getAssignedFrom(),
                assignment.getAssignedTo(),
                assignment.getCreatedBy(),
                assignment.getReason(),
                assignment.getAssignedTo() == null
        );
    }

    private UserHistoryItemDto toManagerDto(MarketerManagerAssignment assignment) {
        User manager = userRepository.findById(assignment.getManagerId()).orElse(null);
        return new UserHistoryItemDto(
                assignment.getId(),
                "MANAGER",
                null,
                manager != null ? manager.getFullName() : "Unknown",
                manager != null ? manager.getEmail() : null,
                assignment.getAssignedFrom(),
                assignment.getAssignedTo(),
                assignment.getCreatedBy(),
                assignment.getReason(),
                assignment.getAssignedTo() == null
        );
    }
}