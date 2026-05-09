package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.auth.entity.Role;
import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.auth.entity.UserStatus;
import com.omnichannel.domain.auth.repository.UserRepository;
import com.omnichannel.domain.conversation.dto.ConversationDto;
import com.omnichannel.domain.conversation.entity.*;
import com.omnichannel.domain.conversation.repository.ConversationAssignmentHistoryRepository;
import com.omnichannel.domain.conversation.repository.ConversationRepository;
import com.omnichannel.domain.conversation.repository.RoutingSettingsRepository;
import com.omnichannel.domain.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Handles automatic and manual conversation assignment based on configured routing strategy.
 *
 * <p>Routing strategies:
 * <ul>
 *   <li>ROUND_ROBIN  – agents take turns in a rotating order</li>
 *   <li>MOST_IDLE    – assign to agent with fewest active conversations</li>
 *   <li>DATA_BASED   – assign to agent with most resolved conversations on this channel (predictive)</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AgentRoutingService {

    private final RoutingSettingsRepository routingSettingsRepository;
    private final ConversationAssignmentHistoryRepository assignmentHistoryRepository;
    private final ConversationRepository conversationRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final SimpMessagingTemplate messagingTemplate;

    // -------------------------------------------------------------------------
    // Auto-assign entry point (called by all inbound messenger services)
    // -------------------------------------------------------------------------

    /**
     * Automatically assigns an agent to the conversation if routing is enabled
     * and no agent is currently assigned.
     *
     * <p>Called by messenger services after creating/finding a conversation.
     */
    @Transactional
    public void autoAssignIfUnassigned(Conversation conversation) {
        if (conversation.getAssignedAgent() != null) {
            return; // already assigned
        }

        RoutingSettings settings = getSettings();
        if (!settings.isEnabled()) {
            return; // routing disabled, leave unassigned
        }

        List<User> available = getAvailableAgents();
        if (available.isEmpty()) {
            log.warn("No available agents for auto-assignment on conversation {}", conversation.getId());
            return;
        }

        User selected = switch (settings.getRoutingType()) {
            case ROUND_ROBIN -> roundRobin(settings, available);
            case MOST_IDLE   -> mostIdle(available);
            case DATA_BASED  -> dataBased(conversation, available);
        };

        doAssign(conversation, selected, null, "AUTO", settings);
        log.info("[Routing:{}] Conversation {} → Agent {} ({})",
                settings.getRoutingType(), conversation.getId(), selected.getId(), selected.getFullName());
    }

    // -------------------------------------------------------------------------
    // Manual reassign (manager action)
    // -------------------------------------------------------------------------

    /**
     * Allows a manager or admin to manually reassign a conversation.
     *
     * @param conversationId target conversation
     * @param agentId        new agent
     * @param assignedBy     the user performing the action (manager/admin)
     * @return updated ConversationDto
     */
    @Transactional
    public ConversationDto manualReassign(UUID conversationId, UUID agentId, User assignedBy) {
        Conversation conversation = conversationRepository.findById(conversationId)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new com.omnichannel.shared.exception.ResourceNotFoundException(
                        "Conversation not found: " + conversationId));

        User agent = userRepository.findById(agentId)
                .orElseThrow(() -> new com.omnichannel.shared.exception.ResourceNotFoundException(
                        "Agent not found: " + agentId));

        doAssign(conversation, agent, assignedBy, "MANUAL", null);
        log.info("[Routing:MANUAL] Conversation {} reassigned to agent {} by {}",
                conversationId, agentId, assignedBy.getId());

        return mapToDto(conversation);
    }

    // -------------------------------------------------------------------------
    // Settings management
    // -------------------------------------------------------------------------

    public RoutingSettings getSettings() {
        return routingSettingsRepository.findFirstByDeletedFalse()
                .orElseThrow(() -> new IllegalStateException("Routing settings row not found in DB"));
    }

    @Transactional
    public RoutingSettings updateSettings(RoutingType type, boolean enabled) {
        RoutingSettings settings = getSettings();
        settings.setRoutingType(type);
        settings.setEnabled(enabled);
        return routingSettingsRepository.save(settings);
    }

    // -------------------------------------------------------------------------
    // Routing algorithms
    // -------------------------------------------------------------------------

    private User roundRobin(RoutingSettings settings, List<User> agents) {
        // Sort agents by UUID for stable, consistent ordering
        agents.sort(Comparator.comparing(u -> u.getId().toString()));

        UUID lastId = settings.getLastAssignedAgent() != null
                ? settings.getLastAssignedAgent().getId()
                : null;

        if (lastId == null) {
            return agents.get(0);
        }

        int lastIdx = -1;
        for (int i = 0; i < agents.size(); i++) {
            if (agents.get(i).getId().equals(lastId)) {
                lastIdx = i;
                break;
            }
        }
        // Pick next in cycle (wraps around)
        return agents.get((lastIdx + 1) % agents.size());
    }

    private User mostIdle(List<User> agents) {
        // Build map: agentId → activeConversationCount
        Map<UUID, Long> loadMap = new HashMap<>();
        conversationRepository.countActiveConversationsByAgent()
                .forEach(row -> loadMap.put((UUID) row[0], (Long) row[1]));

        // Pick agent with minimum load (default 0 if not in map)
        return agents.stream()
                .min(Comparator.comparingLong(u -> loadMap.getOrDefault(u.getId(), 0L)))
                .orElse(agents.get(0));
    }

    private User dataBased(Conversation conversation, List<User> agents) {
        ChannelType channelType = conversation.getChannel() != null
                ? conversation.getChannel().getType()
                : null;

        if (channelType == null) {
            return mostIdle(agents); // fallback
        }

        Map<UUID, Long> resolvedMap = new HashMap<>();
        assignmentHistoryRepository.countResolvedByAgentForChannelType(channelType)
                .forEach(row -> resolvedMap.put((UUID) row[0], (Long) row[1]));

        Set<UUID> agentIds = agents.stream().map(User::getId).collect(Collectors.toSet());

        // Among available agents, pick the one with most resolved conversations on this channel
        Optional<Map.Entry<UUID, Long>> best = resolvedMap.entrySet().stream()
                .filter(e -> agentIds.contains(e.getKey()))
                .max(Map.Entry.comparingByValue());

        if (best.isPresent()) {
            UUID bestId = best.get().getKey();
            return agents.stream()
                    .filter(u -> u.getId().equals(bestId))
                    .findFirst()
                    .orElse(mostIdle(agents)); // safety fallback
        }

        // No history yet → fall back to most idle
        return mostIdle(agents);
    }

    // -------------------------------------------------------------------------
    // Core assignment logic
    // -------------------------------------------------------------------------

    private void doAssign(Conversation conversation, User agent, User assignedBy,
                          String method, RoutingSettings settings) {
        // Close any existing open assignment history entry
        assignmentHistoryRepository
                .findFirstByConversationIdAndUnassignedAtIsNullAndDeletedFalseOrderByAssignedAtDesc(
                        conversation.getId())
                .ifPresent(prev -> {
                    prev.setUnassignedAt(LocalDateTime.now());
                    assignmentHistoryRepository.save(prev);
                });

        // Update conversation
        conversation.setAssignedAgent(agent);
        conversation.setStatus(ConversationStatus.ASSIGNED);
        conversationRepository.save(conversation);

        // Record history
        ConversationAssignmentHistory history = ConversationAssignmentHistory.builder()
                .conversation(conversation)
                .agent(agent)
                .assignedBy(assignedBy)
                .assignmentMethod(method)
                .assignedAt(LocalDateTime.now())
                .build();
        assignmentHistoryRepository.save(history);

        // Update round-robin pointer
        if (settings != null) {
            settings.setLastAssignedAgent(agent);
            routingSettingsRepository.save(settings);
        }

        // Notify agent via WebSocket/push
        ConversationDto dto = mapToDto(conversation);
        try {
            notificationService.notifyAgentNewConversation(agent.getId(), dto);
        } catch (Exception e) {
            log.warn("Failed to push assignment notification to agent {}: {}", agent.getId(), e.getMessage());
        }

        // Broadcast to manager topic so dashboards update in real-time
        try {
            Map<String, Object> event = new HashMap<>();
            event.put("type", "CONVERSATION_ASSIGNED");
            event.put("conversationId", conversation.getId().toString());
            event.put("agentId", agent.getId().toString());
            event.put("agentName", agent.getFullName());
            event.put("method", method);
            messagingTemplate.convertAndSend("/topic/routing/assignments", event);
        } catch (Exception e) {
            log.warn("Failed to broadcast assignment event: {}", e.getMessage());
        }
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private List<User> getAvailableAgents() {
        return userRepository.findAllByRoleAndStatusAndDeletedFalse(Role.AGENT, UserStatus.ACTIVE);
    }

    private ConversationDto mapToDto(Conversation c) {
        User agent = c.getAssignedAgent();
        long msgCount = c.getMessages() != null ? c.getMessages().size() : 0;
        return new ConversationDto(
                c.getId(),
                c.getCustomer() != null ? c.getCustomer().getId() : null,
                c.getCustomer() != null ? c.getCustomer().getFullName() : null,
                c.getCustomer() != null ? c.getCustomer().getPhone() : null,
                c.getChannel() != null ? c.getChannel().getId() : null,
                c.getChannel() != null ? c.getChannel().getName() : null,
                c.getChannel() != null ? c.getChannel().getType() : null,
                agent != null ? agent.getId() : null,
                agent != null ? agent.getFullName() : null,
                c.getStatus(),
                c.getPriority(),
                c.getSubject(),
                c.getLastMessageContent(),
                c.getLastMessageAt(),
                c.getUnreadCount(),
                msgCount,
                false,
                false,
                c.isPinned(),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }
}
