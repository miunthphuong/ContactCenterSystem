package com.omnichannel.domain.auth.service;

import com.omnichannel.domain.auth.dto.AssignManagerRequest;
import com.omnichannel.domain.auth.dto.ManagerAssignmentDto;
import com.omnichannel.domain.auth.entity.AgentManagerAssignment;
import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.auth.repository.AgentManagerAssignmentRepository;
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
public class AgentManagerAssignmentService {

    private final AgentManagerAssignmentRepository assignmentRepository;
    private final UserRepository userRepository;

    @Transactional
    public ManagerAssignmentDto assignManager(UUID agentId, AssignManagerRequest request) {
        User agent = userRepository.findById(agentId)
                .orElseThrow(() -> new ResourceNotFoundException("Agent not found: " + agentId));

        User manager = userRepository.findById(request.managerId())
                .orElseThrow(() -> new ResourceNotFoundException("Manager not found: " + request.managerId()));

        // End previous assignment
        assignmentRepository.findCurrentAssignmentByAgentId(agentId)
                .ifPresent(prev -> {
                    prev.setAssignedTo(LocalDateTime.now());
                    assignmentRepository.save(prev);
                    log.info("Ended previous assignment: agent={}, manager={}", agentId, prev.getManagerId());
                });

        // Create new assignment
        AgentManagerAssignment assignment = AgentManagerAssignment.builder()
                .agentId(agentId)
                .managerId(request.managerId())
                .assignedFrom(LocalDateTime.now())
                .reason(request.reason())
                .build();

        AgentManagerAssignment saved = assignmentRepository.save(assignment);
        log.info("New assignment: agent={}, manager={}", agentId, request.managerId());

        return toDto(saved, manager);
    }

    @Transactional(readOnly = true)
    public List<ManagerAssignmentDto> getAssignmentHistory(UUID agentId) {
        List<AgentManagerAssignment> assignments = assignmentRepository.findAllByAgentIdAndDeletedFalseOrderByAssignedFromDesc(agentId);
        
        return assignments.stream()
                .map(a -> {
                    User manager = userRepository.findById(a.getManagerId())
                            .orElse(null);
                    return toDto(a, manager);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public ManagerAssignmentDto getCurrentAssignment(UUID agentId) {
        AgentManagerAssignment assignment = assignmentRepository.findCurrentAssignmentByAgentId(agentId)
                .orElse(null);

        if (assignment == null) return null;

        User manager = userRepository.findById(assignment.getManagerId())
                .orElse(null);

        return toDto(assignment, manager);
    }

    private ManagerAssignmentDto toDto(AgentManagerAssignment assignment, User manager) {
        return new ManagerAssignmentDto(
                assignment.getId(),
                assignment.getAgentId(),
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
