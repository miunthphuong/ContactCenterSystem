package com.omnichannel.domain.system.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class DataBackupDto {
    private UUID id;
    private LocalDateTime createdAt;
    private LocalDateTime deletedAt;
    private LocalDateTime revertedAt;
    private String createdByEmail;
    private String description;
    private String status;
    private String flag;
    private String comment;
    private int revertCount;
    private List<DomainSnapshot> domains;
    private long totalDeleted;

    @Data
    @Builder
    public static class DomainSnapshot {
        private String domain;
        private String label;
        private long count;
    }
}
