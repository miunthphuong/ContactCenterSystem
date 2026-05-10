package com.omnichannel.domain.system.dto;

import java.util.List;

public record DataResetRequest(
        List<String> domains,    // domain keys to reset, e.g. ["customers","conversations"]
        String description       // optional note
) {}
