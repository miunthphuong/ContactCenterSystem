package com.omnichannel.domain.ticket.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record TicketCommentDto(
        UUID id,
        UUID ticketId,
        UUID authorId,
        String authorName,
        String content,
        boolean internal,
        List<String> attachments,
        LocalDateTime createdAt
) {}
