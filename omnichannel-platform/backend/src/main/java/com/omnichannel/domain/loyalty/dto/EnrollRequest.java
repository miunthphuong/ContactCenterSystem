package com.omnichannel.domain.loyalty.dto;

import java.util.UUID;

public record EnrollRequest(UUID customerId, UUID programId) {}
