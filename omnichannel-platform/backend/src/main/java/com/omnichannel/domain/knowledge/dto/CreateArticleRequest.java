package com.omnichannel.domain.knowledge.dto;

import jakarta.validation.constraints.NotBlank;

import java.util.List;
import java.util.UUID;

public record CreateArticleRequest(
        @NotBlank(message = "Title is required") String title,
        String slug,
        String content,
        String summary,
        UUID categoryId,
        List<String> tags
) {}
