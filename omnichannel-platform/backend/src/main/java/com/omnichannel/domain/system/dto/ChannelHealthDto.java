package com.omnichannel.domain.system.dto;

import com.omnichannel.domain.conversation.entity.ChannelType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChannelHealthDto {
    private ChannelType type;
    private String name;
    private boolean isActive;
    private boolean isConnected;
    private int pendingMessageCount;
    private int failedMessageCount;
    private LocalDateTime lastActivityAt;
    private String status; // "HEALTHY", "WARNING", "ERROR"
    private String issue; // Description of the issue if any
}
