package com.omnichannel.domain.system.entity;

import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "system_issues", indexes = {
        @Index(name = "idx_system_issues_status", columnList = "status"),
        @Index(name = "idx_system_issues_component", columnList = "component"),
        @Index(name = "idx_system_issues_occurred_at", columnList = "occurred_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SystemIssue extends BaseEntity {

    @Column(length = 50)
    private String severity; // "INFO", "WARNING", "ERROR", "CRITICAL"

    @Column(length = 50)
    private String component; // "CHANNEL", "DATABASE", "QUEUE", "AGENT", "WEBSOCKET", "MESSAGE"

    @Column(length = 200)
    private String title;

    @Column(columnDefinition = "text")
    private String description;

    @Column(name = "occurred_at")
    private java.time.LocalDateTime occurredAt;

    @Column(name = "resolved_at")
    private java.time.LocalDateTime resolvedAt;

    @Column(length = 50)
    private String status; // "ACTIVE", "RESOLVED", "INVESTIGATING"

    @Column(length = 200)
    private String affectedResource; // Channel name, agent ID, etc.

    @Column(length = 500)
    private String stackTrace;

    @Builder.Default
    private boolean isNotified = false;
}
