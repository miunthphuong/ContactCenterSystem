package com.omnichannel.domain.system.dto;

public record DataBackupUpdateRequest(
        String flag,    // STABLE | DEMO | TESTING | EXPERIMENTAL | null (clears flag)
        String comment  // free-text annotation; null means no change
) {}
