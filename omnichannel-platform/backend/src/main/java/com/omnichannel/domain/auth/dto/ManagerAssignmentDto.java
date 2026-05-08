package com.omnichannel.domain.auth.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record ManagerAssignmentDto(
    UUID id,
    UUID agentOrMarketerId,
    UUID managerId,
    String managerName,
    String managerEmail,
    LocalDateTime assignedFrom,
    LocalDateTime assignedTo,
    String reason,
    Boolean isActive
) {}
