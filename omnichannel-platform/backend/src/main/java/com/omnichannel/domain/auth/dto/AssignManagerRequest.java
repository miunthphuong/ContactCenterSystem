package com.omnichannel.domain.auth.dto;

import java.util.UUID;

public record AssignManagerRequest(
    UUID managerId,
    String reason
) {}
