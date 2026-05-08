package com.omnichannel.domain.auth.service;

import com.omnichannel.domain.auth.dto.AssignManagerRequest;
import com.omnichannel.domain.auth.dto.ManagerAssignmentDto;
import com.omnichannel.domain.auth.entity.MarketerManagerAssignment;
import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.auth.repository.MarketerManagerAssignmentRepository;
import com.omnichannel.domain.auth.repository.UserRepository;
import com.omnichannel.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class MarketerManagerAssignmentService {

    private final MarketerManagerAssignmentRepository assignmentRepository;
    private final UserRepository userRepository;

    @Transactional
    public ManagerAssignmentDto assignManager(UUID marketerId, AssignManagerRequest request) {
        User marketer = userRepository.findById(marketerId)
                .orElseThrow(() -> new ResourceNotFoundException("Marketer not found: " + marketerId));

        User manager = userRepository.findById(request.managerId())
                .orElseThrow(() -> new ResourceNotFoundException("Manager not found: " + request.managerId()));

        // End previous assignment
        assignmentRepository.findCurrentAssignmentByMarketerId(marketerId)
                .ifPresent(prev -> {
                    prev.setAssignedTo(LocalDateTime.now());
                    assignmentRepository.save(prev);
                    log.info("Ended previous assignment: marketer={}, manager={}", marketerId, prev.getManagerId());
                });

        // Create new assignment
        MarketerManagerAssignment assignment = MarketerManagerAssignment.builder()
                .marketerId(marketerId)
                .managerId(request.managerId())
                .assignedFrom(LocalDateTime.now())
                .reason(request.reason())
                .build();

        MarketerManagerAssignment saved = assignmentRepository.save(assignment);
        log.info("New assignment: marketer={}, manager={}", marketerId, request.managerId());

        return toDto(saved, manager);
    }

    @Transactional(readOnly = true)
    public List<ManagerAssignmentDto> getAssignmentHistory(UUID marketerId) {
        List<MarketerManagerAssignment> assignments = assignmentRepository.findAllByMarketerIdAndDeletedFalseOrderByAssignedFromDesc(marketerId);
        
        return assignments.stream()
                .map(a -> {
                    User manager = userRepository.findById(a.getManagerId())
                            .orElse(null);
                    return toDto(a, manager);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public ManagerAssignmentDto getCurrentAssignment(UUID marketerId) {
        MarketerManagerAssignment assignment = assignmentRepository.findCurrentAssignmentByMarketerId(marketerId)
                .orElse(null);

        if (assignment == null) return null;

        User manager = userRepository.findById(assignment.getManagerId())
                .orElse(null);

        return toDto(assignment, manager);
    }

    private ManagerAssignmentDto toDto(MarketerManagerAssignment assignment, User manager) {
        return new ManagerAssignmentDto(
                assignment.getId(),
                assignment.getMarketerId(),
                assignment.getManagerId(),
                manager != null ? manager.getFullName() : "Unknown",
                manager != null ? manager.getEmail() : "unknown@example.com",
                assignment.getAssignedFrom(),
                assignment.getAssignedTo(),
                assignment.getReason(),
                assignment.getAssignedTo() == null
        );
    }
}
