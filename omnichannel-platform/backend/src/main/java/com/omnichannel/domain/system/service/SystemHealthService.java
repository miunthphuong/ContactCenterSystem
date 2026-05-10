package com.omnichannel.domain.system.service;

import com.omnichannel.domain.conversation.entity.Channel;
import com.omnichannel.domain.conversation.entity.Conversation;
import com.omnichannel.domain.conversation.entity.ConversationStatus;
import com.omnichannel.domain.conversation.entity.Message;
import com.omnichannel.domain.conversation.repository.ChannelRepository;
import com.omnichannel.domain.conversation.repository.ConversationRepository;
import com.omnichannel.domain.conversation.repository.MessageRepository;
import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.auth.entity.UserStatus;
import com.omnichannel.domain.auth.repository.UserRepository;
import com.omnichannel.domain.system.dto.ChannelHealthDto;
import com.omnichannel.domain.system.dto.SystemHealthDto;
import com.omnichannel.domain.system.dto.SystemIssueDto;
import com.omnichannel.domain.system.entity.SystemIssue;
import com.omnichannel.domain.system.repository.SystemIssueRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class SystemHealthService {

    private final ChannelRepository channelRepository;
    private final MessageRepository messageRepository;
    private final ConversationRepository conversationRepository;
    private final UserRepository userRepository;
    private final SystemIssueRepository systemIssueRepository;
    private final JdbcTemplate jdbcTemplate;

    public SystemHealthDto getSystemHealth() {
        try {
            LocalDateTime now = LocalDateTime.now();
            LocalDateTime last24Hours = now.minusHours(24);

            // Check database
            boolean dbConnected = checkDatabaseConnection();

            // Get channel health
            List<ChannelHealthDto> channels = getChannelHealth();
            int activeChannels = (int) channels.stream().filter(ChannelHealthDto::isActive).count();
            int healthyChannels = (int) channels.stream().filter(c -> "HEALTHY".equals(c.getStatus())).count();

            // Message stats
            long pendingMessages = countPendingMessages();
            long failedMessages = countFailedMessages();
            long totalMessages = messageRepository.count();
            long messagesLast24Hours = countMessagesCreatedAfter(last24Hours);

            // Agent stats
                List<User> allAgents = userRepository.findAllByDeletedFalse(
                    org.springframework.data.domain.PageRequest.of(0, 1000)).getContent();
            int onlineAgents = (int) allAgents.stream()
                    .filter(u -> u.getStatus() == UserStatus.ACTIVE)
                    .count();

            // Conversation stats
            long totalConversations = conversationRepository.count();
                long activeConversations = conversationRepository.countByStatusAndDeletedFalse(
                    ConversationStatus.IN_PROGRESS);
            long waitingConversations = conversationRepository.countByStatusAndDeletedFalse(
                    ConversationStatus.PENDING);

            // Recent issues
            List<SystemIssueDto> recentIssues = getRecentIssues(10);

            // Determine overall status
            String overallStatus = determineOverallStatus(channels, pendingMessages, failedMessages);

            return SystemHealthDto.builder()
                    .overallStatus(overallStatus)
                    .lastCheckAt(now)
                    .databaseConnected(dbConnected)
                    .databaseStatus(dbConnected ? "CONNECTED" : "DISCONNECTED")
                    .totalChannels(channels.size())
                    .activeChannels(activeChannels)
                    .healthyChannels(healthyChannels)
                    .channels(channels)
                    .totalMessages(totalMessages)
                    .pendingMessages(pendingMessages)
                    .failedMessages(failedMessages)
                    .messagesLast24Hours(messagesLast24Hours)
                    .totalAgents(allAgents.size())
                    .onlineAgents(onlineAgents)
                    .totalConversations((int) totalConversations)
                    .activeConversations((int) activeConversations)
                    .waitingConversations((int) waitingConversations)
                    .websocketHealthy(true)
                    .recentIssues(recentIssues)
                    .systemInfo(getSystemInfo())
                    .build();
        } catch (Exception e) {
            log.error("Error getting system health", e);
            return SystemHealthDto.builder()
                    .overallStatus("ERROR")
                    .lastCheckAt(LocalDateTime.now())
                    .databaseConnected(false)
                    .recentIssues(List.of())
                    .build();
        }
    }

    private List<ChannelHealthDto> getChannelHealth() {
        List<ChannelHealthDto> result = new ArrayList<>();
        List<Channel> channels = channelRepository.findByActiveTrue();

        for (Channel channel : channels) {
            int pendingCount = countPendingMessagesForChannel(channel.getId());
            int failedCount = countFailedMessagesForChannel(channel.getId());
            LocalDateTime lastActivity = getLastChannelActivity(channel.getId());

            String status = "HEALTHY";
            String issue = null;

            if (!channel.isActive()) {
                status = "WARNING";
                issue = "Channel is inactive";
            } else if (failedCount > 5) {
                status = "ERROR";
                issue = "Multiple failed messages (" + failedCount + ")";
            } else if (pendingCount > 20) {
                status = "WARNING";
                issue = "High pending message count (" + pendingCount + ")";
            }

            result.add(ChannelHealthDto.builder()
                    .type(channel.getType())
                    .name(channel.getName())
                    .isActive(channel.isActive())
                    .isConnected(checkChannelConnection(channel))
                    .pendingMessageCount(pendingCount)
                    .failedMessageCount(failedCount)
                    .lastActivityAt(lastActivity)
                    .status(status)
                    .issue(issue)
                    .build());
        }

        return result;
    }

    private boolean checkDatabaseConnection() {
        try {
            jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            return true;
        } catch (Exception e) {
            log.error("Database connection check failed", e);
            recordIssue("ERROR", "DATABASE", "Database Connection Failed", 
                    "Unable to connect to database: " + e.getMessage(), "DATABASE");
            return false;
        }
    }

    private boolean checkChannelConnection(Channel channel) {
        if (!channel.isActive()) return false;
        // Channel is considered connected if it has any configured credential or identifier
        return channel.getAccessToken() != null
                || channel.getPageId() != null
                || channel.getAccountId() != null
                || channel.getIdentifier() != null
                || channel.getConfig() != null;
    }

    private long countPendingMessages() {
        return conversationRepository.countByStatusAndDeletedFalse(ConversationStatus.PENDING);
    }

    private int countPendingMessagesForChannel(UUID channelId) {
        return (int) conversationRepository.countByChannel_IdAndStatusAndDeletedFalse(channelId, ConversationStatus.PENDING);
    }

    private int countFailedMessagesForChannel(UUID channelId) {
        // No failed-message status exists in the Message entity; always 0
        return 0;
    }

    private long countFailedMessages() {
        // No failed-message status exists in the Message entity; always 0
        return 0L;
    }

    private long countMessagesCreatedAfter(LocalDateTime dateTime) {
        return messageRepository.countByCreatedAtAfter(dateTime);
    }

    private LocalDateTime getLastChannelActivity(UUID channelId) {
        // Get the timestamp of the last message for this channel
        List<Message> messages = messageRepository.findTop1ByConversation_ChannelIdOrderByCreatedAtDesc(channelId);
        return messages.isEmpty() ? null : messages.get(0).getCreatedAt();
    }

    private String determineOverallStatus(List<ChannelHealthDto> channels, long pendingMessages, long failedMessages) {
        if (failedMessages > 10 || channels.stream().anyMatch(c -> "ERROR".equals(c.getStatus()))) {
            return "ERROR";
        }
        if (pendingMessages > 50 || channels.stream().anyMatch(c -> "WARNING".equals(c.getStatus()))) {
            return "WARNING";
        }
        return "HEALTHY";
    }

    private List<SystemIssueDto> getRecentIssues(int limit) {
        Pageable pageable = PageRequest.of(0, limit);
        return systemIssueRepository.findByStatusOrderByOccurredAtDesc("ACTIVE", pageable)
                .map(this::mapToIssueDto)
                .getContent();
    }

    private SystemIssueDto mapToIssueDto(SystemIssue issue) {
        return SystemIssueDto.builder()
                .id(issue.getId().toString())
                .severity(issue.getSeverity())
                .component(issue.getComponent())
                .title(issue.getTitle())
                .description(issue.getDescription())
                .occurredAt(issue.getOccurredAt())
                .resolvedAt(issue.getResolvedAt())
                .status(issue.getStatus())
                .affectedResource(issue.getAffectedResource())
                .build();
    }

    public void recordIssue(String severity, String component, String title, String description, String affectedResource) {
        try {
            SystemIssue issue = SystemIssue.builder()
                    .severity(severity)
                    .component(component)
                    .title(title)
                    .description(description)
                    .affectedResource(affectedResource)
                    .occurredAt(LocalDateTime.now())
                    .status("ACTIVE")
                    .build();
            systemIssueRepository.save(issue);
        } catch (Exception e) {
            log.error("Failed to record issue", e);
        }
    }

    public void resolveIssue(UUID issueId) {
        systemIssueRepository.findById(issueId).ifPresent(issue -> {
            issue.setStatus("RESOLVED");
            issue.setResolvedAt(LocalDateTime.now());
            systemIssueRepository.save(issue);
        });
    }

    public List<SystemIssueDto> getIssuesByComponent(String component) {
        return systemIssueRepository.findByComponentAndStatusOrderByOccurredAtDesc(component, "ACTIVE")
                .stream()
                .map(this::mapToIssueDto)
                .toList();
    }

    private Map<String, Object> getSystemInfo() {
        Map<String, Object> info = new HashMap<>();
        info.put("timestamp", LocalDateTime.now());
        info.put("javaVersion", System.getProperty("java.version"));
        info.put("osName", System.getProperty("os.name"));
        info.put("totalMemory", Runtime.getRuntime().totalMemory() / (1024 * 1024) + " MB");
        info.put("freeMemory", Runtime.getRuntime().freeMemory() / (1024 * 1024) + " MB");
        return info;
    }
}
