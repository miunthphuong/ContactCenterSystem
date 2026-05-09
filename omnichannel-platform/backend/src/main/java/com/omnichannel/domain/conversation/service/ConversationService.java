package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.auth.repository.AgentManagerAssignmentRepository;
import com.omnichannel.domain.auth.repository.UserRepository;
import com.omnichannel.domain.conversation.dto.*;
import com.omnichannel.domain.conversation.entity.*;
import com.omnichannel.domain.conversation.repository.ChannelRepository;
import com.omnichannel.domain.conversation.repository.ConversationRepository;
import com.omnichannel.domain.conversation.repository.MessageRepository;
import com.omnichannel.domain.customer.entity.Customer;
import com.omnichannel.domain.customer.repository.CustomerRepository;
import com.omnichannel.domain.notification.service.NotificationService;
import com.omnichannel.shared.dto.PageResponse;
import com.omnichannel.shared.event.ConversationEvent;
import com.omnichannel.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ConversationService {

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final ChannelRepository channelRepository;
    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;
    private final AgentManagerAssignmentRepository agentManagerAssignmentRepository;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final NotificationService notificationService;
    private final FacebookMessengerService facebookMessengerService;
    private final WhatsAppMessengerService whatsAppMessengerService;
    private final InstagramMessengerService instagramMessengerService;
    private final ZaloMessengerService zaloMessengerService;
    private final TelegramMessengerService telegramMessengerService;
    private final EmailMessengerService emailMessengerService;
    private final SmsMessengerService smsMessengerService;

    @Transactional(readOnly = true)
    public PageResponse<ConversationDto> getAll(ConversationStatus status, String channelType, Pageable pageable) {
        Page<ConversationDto> page;
        ChannelType parsedChannelType = parseChannelType(channelType);

        if (status != null && parsedChannelType != null) {
            page = conversationRepository
                    .findByStatusAndChannelTypeAndDeletedFalse(status, parsedChannelType, pageable)
                    .map(this::mapToDto);
        } else if (status != null) {
            page = conversationRepository.findByStatusAndDeletedFalse(status, pageable).map(this::mapToDto);
        } else if (parsedChannelType != null) {
            page = conversationRepository.findByChannelTypeAndDeletedFalse(parsedChannelType, pageable).map(this::mapToDto);
        } else {
            page = conversationRepository.findAllByDeletedFalse(pageable).map(this::mapToDto);
        }
        return PageResponse.from(page);
    }

    /**
     * Role-aware conversation list:
     * - AGENT sees only conversations assigned to them.
     * - AGENT_MANAGER sees only conversations of their directly assigned agents.
     * - SYSTEM_ADMIN and others see everything.
     */
    @Transactional(readOnly = true)
    public PageResponse<ConversationDto> getForUser(User currentUser,
                                                    ConversationStatus status,
                                                    String channelType,
                                                    Pageable pageable) {
        if (currentUser.getRole() == com.omnichannel.domain.auth.entity.Role.AGENT) {
            return getForAgent(currentUser.getId(), status, channelType, pageable);
        }
        if (currentUser.getRole() == com.omnichannel.domain.auth.entity.Role.AGENT_MANAGER) {
            return getForManager(currentUser.getId(), status, channelType, pageable);
        }
        return getAll(status, channelType, pageable);
    }

    @Transactional(readOnly = true)
    public PageResponse<ConversationDto> getForManager(UUID managerId,
                                                       ConversationStatus status,
                                                       String channelType,
                                                       Pageable pageable) {
        List<UUID> agentIds = agentManagerAssignmentRepository
                .findActiveAgentsByManagerId(managerId)
                .stream()
                .map(a -> a.getAgentId())
                .toList();

        if (agentIds.isEmpty()) {
            return PageResponse.from(org.springframework.data.domain.Page.empty(pageable));
        }

        ChannelType parsedChannelType = parseChannelType(channelType);
        Page<ConversationDto> page;

        if (status != null && parsedChannelType != null) {
            page = conversationRepository
                    .findByAssignedAgentIdInAndStatusAndChannelTypeAndDeletedFalse(agentIds, status, parsedChannelType, pageable)
                    .map(this::mapToDto);
        } else if (status != null) {
            page = conversationRepository
                    .findByAssignedAgentIdInAndStatusAndDeletedFalse(agentIds, status, pageable)
                    .map(this::mapToDto);
        } else if (parsedChannelType != null) {
            page = conversationRepository
                    .findByAssignedAgentIdInAndChannelTypeAndDeletedFalse(agentIds, parsedChannelType, pageable)
                    .map(this::mapToDto);
        } else {
            page = conversationRepository
                    .findByAssignedAgentIdInAndDeletedFalse(agentIds, pageable)
                    .map(this::mapToDto);
        }
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public PageResponse<ConversationDto> getForAgent(UUID agentId,
                                                     ConversationStatus status,
                                                     String channelType,
                                                     Pageable pageable) {
        ChannelType parsedChannelType = parseChannelType(channelType);
        Page<ConversationDto> page;

        if (status != null && parsedChannelType != null) {
            page = conversationRepository
                    .findByAssignedAgentIdAndStatusAndChannelTypeAndDeletedFalse(agentId, status, parsedChannelType, pageable)
                    .map(this::mapToDto);
        } else if (status != null) {
            page = conversationRepository
                    .findByAssignedAgentIdAndStatusAndDeletedFalse(agentId, status, pageable)
                    .map(this::mapToDto);
        } else if (parsedChannelType != null) {
            page = conversationRepository
                    .findByAssignedAgentIdAndChannelTypeAndDeletedFalse(agentId, parsedChannelType, pageable)
                    .map(this::mapToDto);
        } else {
            page = conversationRepository
                    .findByAssignedAgentIdAndDeletedFalse(agentId, pageable)
                    .map(this::mapToDto);
        }
        return PageResponse.from(page);
    }

    private ChannelType parseChannelType(String channelType) {
        if (channelType == null || channelType.isBlank()) return null;
        try {
            return ChannelType.valueOf(channelType);
        } catch (IllegalArgumentException ignored) {
            return null;
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<ConversationDto> getByAgent(UUID agentId, Pageable pageable) {
        Page<ConversationDto> page = conversationRepository
                .findByAssignedAgentIdAndDeletedFalse(agentId, pageable)
                .map(this::mapToDto);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public PageResponse<ConversationDto> getByCustomer(UUID customerId, Pageable pageable) {
        Page<ConversationDto> page = conversationRepository
                .findByCustomerIdAndDeletedFalse(customerId, pageable)
                .map(this::mapToDto);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public ConversationDto getById(UUID id) {
        Conversation conversation = conversationRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found: " + id));
        return mapToDto(conversation);
    }

    @Transactional
    public ConversationDto create(CreateConversationRequest request) {
        Customer customer = customerRepository.findById(request.customerId())
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + request.customerId()));

        Channel channel = channelRepository.findById(request.channelId())
                .orElseThrow(() -> new ResourceNotFoundException("Channel not found: " + request.channelId()));

        Conversation conversation = Conversation.builder()
                .customer(customer)
                .channel(channel)
                .status(ConversationStatus.OPEN)
                .priority(request.priority() != null ? request.priority() : "MEDIUM")
                .subject(request.subject())
                .lastMessageAt(LocalDateTime.now())
                .build();

        conversation = conversationRepository.save(conversation);
        log.info("Conversation created: {}", conversation.getId());
        return mapToDto(conversation);
    }

    @Transactional
    public ConversationDto assignAgent(UUID id, UUID agentId) {
        Conversation conversation = conversationRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found: " + id));

        User agent = userRepository.findById(agentId)
                .orElseThrow(() -> new ResourceNotFoundException("Agent not found: " + agentId));

        conversation.setAssignedAgent(agent);
        conversation.setStatus(ConversationStatus.ASSIGNED);
        conversation = conversationRepository.save(conversation);

        ConversationDto dto = mapToDto(conversation);
        try {
            notificationService.notifyAgentNewConversation(agentId, dto);
        } catch (Exception e) {
            log.warn("Failed to send assignment notification to agent {}: {}", agentId, e.getMessage());
        }
        log.info("Conversation {} assigned to agent {}", id, agentId);
        return dto;
    }

    @Transactional
    public ConversationDto updateStatus(UUID id, ConversationStatus status) {
        Conversation conversation = conversationRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found: " + id));

        conversation.setStatus(status);
        conversation = conversationRepository.save(conversation);
        return mapToDto(conversation);
    }

    @Transactional(readOnly = true)
    public List<MessageDto> getMessages(UUID conversationId) {
        return messageRepository.findByConversationIdOrderByCreatedAtAsc(conversationId)
                .stream()
                .map(this::mapMessageToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public PageResponse<MessageDto> getMessages(UUID conversationId, Pageable pageable) {
        Page<Message> messages = messageRepository.findByConversationIdAndIsDeletedFalseOrderByCreatedAtDesc(conversationId, pageable);
        return PageResponse.from(messages.map(this::mapMessageToDto));
    }

    @Transactional
    public MessageDto sendMessage(SendMessageRequest request, String senderEmail) {
        Conversation conversation = conversationRepository.findById(request.conversationId())
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found: " + request.conversationId()));

        User sender = userRepository.findByEmailAndDeletedFalse(senderEmail).orElse(null);

        Message message = Message.builder()
                .conversation(conversation)
                .senderType(SenderType.AGENT)
                .senderId(sender != null ? sender.getId() : null)
                .senderName(sender != null ? sender.getFullName() : "System")
                .senderAvatar(sender != null ? sender.getAvatar() : null)
                .messageType(request.messageType() != null ? request.messageType() : MessageType.TEXT)
                .content(request.content())
                .fileUrl(request.fileUrl())
                .fileName(request.fileName())
                .fileSize(request.fileSize())
                .build();

        message = messageRepository.save(message);

        // Update conversation last message
        conversation.setLastMessageContent(request.content());
        conversation.setLastMessageAt(LocalDateTime.now());
        conversation.setUnreadCount(conversation.getUnreadCount() + 1);
        conversationRepository.save(conversation);

        MessageDto messageDto = mapMessageToDto(message);

        // Forward reply to the originating channel if needed
        Channel channel = conversation.getChannel();
        if (channel != null && channel.getAccessToken() != null) {
            String externalId = conversation.getCustomer() != null
                    ? conversation.getCustomer().getExternalId() : null;

            if (channel.getType() == ChannelType.FACEBOOK_MESSENGER && externalId != null) {
                facebookMessengerService.sendToFacebook(externalId, channel.getAccessToken(), request.content());
            } else if (channel.getType() == ChannelType.WHATSAPP && externalId != null
                    && channel.getPageId() != null) {
                whatsAppMessengerService.sendToWhatsApp(
                        channel.getPageId(), channel.getAccessToken(), externalId, request.content());
            } else if (channel.getType() == ChannelType.INSTAGRAM && externalId != null) {
                instagramMessengerService.sendToInstagram(externalId, channel.getAccessToken(), request.content());
            } else if (channel.getType() == ChannelType.ZALO_OA && externalId != null
                    && channel.getPageId() != null) {
                zaloMessengerService.sendToZalo(channel.getPageId(), channel.getAccessToken(), externalId, request.content());
            } else if (channel.getType() == ChannelType.TELEGRAM && externalId != null) {
                telegramMessengerService.sendToTelegram(channel.getAccessToken(), externalId, request.content());
            } else if (channel.getType() == ChannelType.EMAIL && externalId != null) {
                emailMessengerService.sendEmail(channel, externalId, "Re: " + conversation.getSubject(), request.content());
            } else if (channel.getType() == ChannelType.SMS && externalId != null) {
                smsMessengerService.sendSms(channel, externalId, request.content());
            } else if (channel.getType() == ChannelType.AMAZON) {
                log.debug("Amazon message saved, awaiting external delivery integration");
            } else if (channel.getType() == ChannelType.EBAY) {
                log.debug("eBay message saved, awaiting external delivery integration");
            } else if (channel.getType() == ChannelType.ETSY) {
                log.debug("Etsy message saved, awaiting external delivery integration");
            } else if (channel.getType() == ChannelType.WALMART) {
                log.debug("Walmart message saved, awaiting external delivery integration");
            } else if (channel.getType() == ChannelType.BEST_BUY) {
                log.debug("Best Buy message saved, awaiting external delivery integration");
            } else if (channel.getType() == ChannelType.TARGET) {
                log.debug("Target message saved, awaiting external delivery integration");
            } else if (channel.getType() == ChannelType.HOME_DEPOT) {
                log.debug("Home Depot message saved, awaiting external delivery integration");
            } else if (channel.getType() == ChannelType.MERCARI) {
                log.debug("Mercari message saved, awaiting external delivery integration");
            }
        }

        // Publish Kafka event
        ConversationEvent event = new ConversationEvent(
                conversation.getId(),
                conversation.getCustomer() != null ? conversation.getCustomer().getId() : null,
                sender != null ? sender.getId() : null,
                messageDto,
                "NEW_MESSAGE",
                LocalDateTime.now()
        );
        kafkaTemplate.send("conversation-events", conversation.getId().toString(), event);

        log.info("Message sent in conversation {}", conversation.getId());
        return messageDto;
    }

    @Transactional
    public void markAsRead(UUID conversationId) {
        messageRepository.markAllAsRead(conversationId, SenderType.AGENT);
        conversationRepository.findById(conversationId).ifPresent(c -> {
            c.setUnreadCount(0);
            conversationRepository.save(c);
        });
    }

    @Transactional
    public void togglePin(UUID conversationId) {
        conversationRepository.findById(conversationId).ifPresent(c -> {
            if (!c.isPinned()) {
                // Check if already at max pinned (default 3)
                long pinnedCount = conversationRepository.countByIsPinnedTrueAndDeletedFalse();
                if (pinnedCount >= 3) {
                    throw new IllegalStateException("Maximum pinned conversations reached (limit: 3)");
                }
            }
            c.setPinned(!c.isPinned());
            conversationRepository.save(c);
        });
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getStats() {
        Map<String, Object> stats = new HashMap<>();
        for (ConversationStatus status : ConversationStatus.values()) {
            stats.put(status.name().toLowerCase(), conversationRepository.countByStatusAndDeletedFalse(status));
        }
        stats.put("total", conversationRepository.count());
        return stats;
    }

    private ConversationDto mapToDto(Conversation c) {
        List<Message> conversationMessages = c.getMessages();
        boolean hasBotMessage = conversationMessages != null
            && conversationMessages.stream().anyMatch(m -> m.getSenderType() == SenderType.BOT);
        boolean hasAgentMessage = conversationMessages != null
            && conversationMessages.stream().anyMatch(m -> m.getSenderType() == SenderType.AGENT);

        Message latestMessage = conversationMessages == null ? null : conversationMessages.stream()
            .filter(m -> m.getCreatedAt() != null)
            .max(java.util.Comparator.comparing(Message::getCreatedAt))
            .orElse(null);
        LocalDateTime effectiveLastMessageAt = latestMessage != null
            ? latestMessage.getCreatedAt()
            : c.getLastMessageAt();
        String effectiveLastMessageContent = latestMessage != null
            ? latestMessage.getContent()
            : c.getLastMessageContent();

        return new ConversationDto(
                c.getId(),
                c.getCustomer() != null ? c.getCustomer().getId() : null,
                c.getCustomer() != null ? c.getCustomer().getFullName() : null,
                c.getCustomer() != null ? c.getCustomer().getPhone() : null,
                c.getChannel() != null ? c.getChannel().getId() : null,
                c.getChannel() != null ? c.getChannel().getName() : null,
                c.getChannel() != null ? c.getChannel().getType() : null,
                c.getAssignedAgent() != null ? c.getAssignedAgent().getId() : null,
                c.getAssignedAgent() != null ? c.getAssignedAgent().getFullName() : null,
                c.getStatus(),
                c.getPriority(),
                c.getSubject(),
                effectiveLastMessageContent,
                effectiveLastMessageAt,
                c.getUnreadCount(),
                conversationMessages != null ? conversationMessages.size() : 0L,
                hasBotMessage,
                hasAgentMessage,
                c.isPinned(),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    private MessageDto mapMessageToDto(Message m) {
        return new MessageDto(
                m.getId(),
                m.getConversation() != null ? m.getConversation().getId() : null,
                m.getSenderType(),
                m.getSenderId(),
                m.getSenderName(),
                m.getSenderAvatar(),
                m.getMessageType(),
                m.getContent(),
                m.getFileUrl(),
                m.getFileName(),
                m.getFileSize(),
                m.isRead(),
                m.isDeleted(),
                m.getMetadata(),
                m.getCreatedAt()
        );
    }
}
