package com.omnichannel.domain.ticket.dto;

import jakarta.validation.constraints.NotBlank;

import java.util.List;

public record AddCommentRequest(
        @NotBlank(message = "Comment content is required") String content,
        boolean internal,
        List<String> attachments
) {}
