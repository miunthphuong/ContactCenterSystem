package com.omnichannel.domain.campaign.dto;

import jakarta.validation.constraints.NotBlank;

public record CreateSegmentRequest(
        @NotBlank(message = "Segment name is required") String name,
        String description,
        String criteria,
        boolean dynamic
) {}
