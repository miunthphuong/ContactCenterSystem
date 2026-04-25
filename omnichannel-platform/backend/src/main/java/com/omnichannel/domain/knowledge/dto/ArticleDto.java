package com.omnichannel.domain.knowledge.dto;

import com.omnichannel.domain.knowledge.entity.ArticleStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record ArticleDto(
        UUID id,
        String title,
        String slug,
        String content,
        String summary,
        UUID categoryId,
        String categoryName,
        ArticleStatus status,
        int viewCount,
        List<String> tags,
        UUID authorId,
        String authorName,
        LocalDateTime publishedAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
