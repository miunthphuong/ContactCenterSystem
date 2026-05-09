package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.chatbot.service.ChatbotService;
import com.omnichannel.domain.conversation.dto.MessageDto;
import com.omnichannel.domain.conversation.entity.*;
import com.omnichannel.domain.conversation.repository.ChannelRepository;
import com.omnichannel.domain.conversation.repository.ConversationRepository;
import com.omnichannel.domain.conversation.repository.MessageRepository;
import com.omnichannel.domain.customer.entity.Customer;
import com.omnichannel.domain.customer.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Shared handler for channels that receive messages but don't have a dedicated
 * outbound API configured (TikTok, Shopee, Lazada, Tiki, YouTube, Google Business, Call).
 * Each provider's webhook controller calls handleIncomingMessage() on this service.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GenericChannelMessengerService {

    private final ChannelRepository channelRepository;
    private final CustomerRepository customerRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final ChatbotService chatbotService;
    private final AgentRoutingService agentRoutingService;

    /**
     * Find active channel by type; create customer + conversation + message.
     *
     * @param channelType     e.g. ChannelType.TIKTOK
     * @param senderId        platform-specific sender identifier
     * @param senderName      display name (may be null)
     * @param source          e.g. "TIKTOK" – stored in customer.source
     * @param conversationSubject  subject for new conversations
     * @param text            message body
     * @param pageId          if not null, also filter channel by pageId
     * @return saved MessageDto or null if no channel found
     */
    @Transactional
    public MessageDto handleIncomingMessage(
            ChannelType channelType,
            String senderId,
            String senderName,
            String source,
            String conversationSubject,
            String text,
            String pageId) {

        if (senderId == null || text == null || text.isBlank()) return null;

        Channel channel;
        if (pageId != null && !pageId.isBlank()) {
            channel = channelRepository.findByPageIdAndActiveTrue(pageId).orElse(null);
            if (channel == null || channel.getType() != channelType) {
                channel = channelRepository.findByType(channelType).stream()
                        .filter(Channel::isActive)
                        .filter(ch -> !ch.isDeleted())
                        .findFirst()
                        .orElse(null);
            }
        } else {
            channel = channelRepository.findByType(channelType).stream()
                    .filter(Channel::isActive)
                    .filter(ch -> !ch.isDeleted())
                    .findFirst()
                    .orElse(null);
        }

        if (channel == null) {
            log.warn("No active {} channel found", channelType);
            return null;
        }

        String displayName = (senderName != null && !senderName.isBlank()) ? senderName
                : source + " User " + senderId.substring(Math.max(0, senderId.length() - 6));

        // Make channel final for lambda reference
        final Channel finalChannel = channel;

        Customer customer = customerRepository.findByExternalIdAndDeletedFalse(senderId)
                .orElseGet(() -> {
                    Customer c = Customer.builder()
                            .fullName(displayName)
                            .externalId(senderId)
                            .source(source)
                            .build();
                    return customerRepository.save(c);
                });

        Conversation conversation = conversationRepository
                .findFirstByCustomerIdAndChannelIdAndStatusNotAndDeletedFalse(
                        customer.getId(), finalChannel.getId(), ConversationStatus.CLOSED)
                .orElseGet(() -> {
                    Conversation c = Conversation.builder()
                            .customer(customer)
                            .channel(finalChannel)
                            .status(ConversationStatus.OPEN)
                            .priority("MEDIUM")
                            .subject(conversationSubject)
                            .lastMessageAt(LocalDateTime.now())
                            .build();
                    return conversationRepository.save(c);
                });

        // Auto-assign to an agent via configured routing strategy
        agentRoutingService.autoAssignIfUnassigned(conversation);

        Message message = Message.builder()
                .conversation(conversation)
                .senderType(SenderType.CUSTOMER)
                .senderId(customer.getId())
                .senderName(customer.getFullName())
                .senderAvatar(customer.getAvatar())
                .messageType(MessageType.TEXT)
                .content(text)
                .build();
        message = messageRepository.save(message);

        conversation.setLastMessageContent(text);
        conversation.setLastMessageAt(LocalDateTime.now());
        conversation.setUnreadCount(conversation.getUnreadCount() + 1);
        conversationRepository.save(conversation);

        MessageDto dto = new MessageDto(
                message.getId(),
                conversation.getId(),
                SenderType.CUSTOMER,
                customer.getId(),
                customer.getFullName(),
                customer.getAvatar(),
                MessageType.TEXT,
                text,
                null, null, null,
                false, false, null,
                message.getCreatedAt()
        );
        messagingTemplate.convertAndSend("/topic/conversations/" + conversation.getId(), dto);

        // Notify agent of new customer message
        java.util.Map<String, Object> notif = new java.util.HashMap<>();
        notif.put("type", "NEW_MESSAGE");
        notif.put("message", customer.getFullName() + ": " + (text.length() > 60 ? text.substring(0, 57) + "..." : text));
        notif.put("conversationId", conversation.getId().toString());
        if (conversation.getAssignedAgent() != null) {
            messagingTemplate.convertAndSend("/queue/notifications/" + conversation.getAssignedAgent().getId(), notif);
        } else {
            messagingTemplate.convertAndSend("/topic/agent-notifications", notif);
        }

        log.info("{} message from senderId={} saved in conversation={}", channelType, senderId, conversation.getId());

        // Chatbot auto-reply (agents can also reply manually via ConversationService)
        String aiReply = chatbotService.processAutoReply(conversation, text);
        if (aiReply != null) {
            log.info("Chatbot auto-reply generated for {} conversation={}, outbound send not implemented for this channel",
                    channelType, conversation.getId());
            // Store bot reply as a message so agents/customers see it in frontend
            Message botMsg = Message.builder()
                    .conversation(conversation)
                    .senderType(SenderType.BOT)
                    .senderName("Bot")
                    .messageType(MessageType.TEXT)
                    .content(aiReply)
                    .build();
            messageRepository.save(botMsg);
            MessageDto botDto = new MessageDto(
                    botMsg.getId(), conversation.getId(),
                    SenderType.BOT, null, "Bot", null,
                    MessageType.TEXT, aiReply,
                    null, null, null, false, false, null, botMsg.getCreatedAt()
            );
            messagingTemplate.convertAndSend("/topic/conversations/" + conversation.getId(), botDto);
        }

        return dto;
    }
}
