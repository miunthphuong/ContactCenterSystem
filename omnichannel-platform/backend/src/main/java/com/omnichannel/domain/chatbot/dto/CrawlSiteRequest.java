package com.omnichannel.domain.chatbot.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record CrawlSiteRequest(
        @NotBlank String name,
        @NotBlank String rootUrl,
        @Min(1) @Max(30) Integer maxPages
) {
}
