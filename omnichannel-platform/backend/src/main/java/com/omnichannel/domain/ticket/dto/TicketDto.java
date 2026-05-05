package com.omnichannel.domain.ticket.dto;

import com.omnichannel.domain.ticket.entity.TicketPriority;
import com.omnichannel.domain.ticket.entity.TicketStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record TicketDto(
        UUID id,
        String ticketNumber,
        UUID customerId,
        String customerName,
        String customerPhone,
        UUID assignedAgentId,
        String agentName,
        UUID channelId,
        String channelName,
        List<UUID> conversationIds,
        String title,
        String description,
        TicketStatus status,
        TicketPriority priority,
        String category,
        String subCategory,
        LocalDateTime slaDueAt,
        LocalDateTime resolvedAt,
        LocalDateTime closedAt,
        int reopenCount,
        List<TicketCommentDto> comments,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
