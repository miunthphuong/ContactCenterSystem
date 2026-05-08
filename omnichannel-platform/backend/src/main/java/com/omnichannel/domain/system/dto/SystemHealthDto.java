package com.omnichannel.domain.system.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SystemHealthDto {
    private String overallStatus; // "HEALTHY", "WARNING", "ERROR"
    private LocalDateTime lastCheckAt;
    
    // Database
    private boolean databaseConnected;
    private String databaseStatus;
    
    // Channels
    private int totalChannels;
    private int activeChannels;
    private int healthyChannels;
    private List<ChannelHealthDto> channels;
    
    // Messages
    private long totalMessages;
    private long pendingMessages;
    private long failedMessages;
    private long messagesLast24Hours;
    
    // Agents
    private int totalAgents;
    private int onlineAgents;
    private int onCallAgents;
    private int idleAgents;
    
    // Queue
    private int totalConversations;
    private int activeConversations;
    private int waitingConversations;
    
    // WebSocket
    private int activeConnections;
    private boolean websocketHealthy;
    
    // Recent Issues
    private List<SystemIssueDto> recentIssues;
    
    // System Info
    private Map<String, Object> systemInfo;
}
