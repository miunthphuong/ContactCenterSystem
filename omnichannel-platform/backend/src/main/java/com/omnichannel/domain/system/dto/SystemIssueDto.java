package com.omnichannel.domain.system.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SystemIssueDto {
    private String id;
    private String severity; // "INFO", "WARNING", "ERROR", "CRITICAL"
    private String component; // "CHANNEL", "DATABASE", "QUEUE", "AGENT", "WEBSOCKET", "MESSAGE"
    private String title;
    private String description;
    private LocalDateTime occurredAt;
    private LocalDateTime resolvedAt;
    private String status; // "ACTIVE", "RESOLVED", "INVESTIGATING"
    private String affectedResource; // Channel name, agent name, etc.
}
