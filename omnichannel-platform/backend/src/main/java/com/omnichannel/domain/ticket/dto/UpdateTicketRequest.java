package com.omnichannel.domain.ticket.dto;

import com.omnichannel.domain.ticket.entity.TicketPriority;
import com.omnichannel.domain.ticket.entity.TicketStatus;

import java.time.LocalDateTime;
import java.util.UUID;

public record UpdateTicketRequest(
        String title,
        String description,
        TicketStatus status,
        TicketPriority priority,
        String category,
        String subCategory,
        UUID assignedAgentId,
        LocalDateTime slaDueAt
) {}
