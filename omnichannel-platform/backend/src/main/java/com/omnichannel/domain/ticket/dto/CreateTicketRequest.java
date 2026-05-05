package com.omnichannel.domain.ticket.dto;

import com.omnichannel.domain.ticket.entity.TicketPriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record CreateTicketRequest(
        @NotNull(message = "Customer ID is required") UUID customerId,
        UUID assignedAgentId,
        UUID channelId,
        List<UUID> conversationIds,
        @NotBlank(message = "Title is required") String title,
        String description,
        TicketPriority priority,
        String category,
        String subCategory,
        LocalDateTime slaDueAt
) {}
