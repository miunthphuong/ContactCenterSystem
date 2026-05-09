package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.chatbot.service.ChatbotService;
import com.omnichannel.domain.conversation.dto.FacebookWebhookRequest;
import com.omnichannel.domain.conversation.dto.MessageDto;
import com.omnichannel.domain.conversation.entity.*;
import com.omnichannel.domain.conversation.repository.ChannelRepository;
import com.omnichannel.domain.conversation.repository.ConversationRepository;
import com.omnichannel.domain.conversation.repository.MessageRepository;
import com.omnichannel.domain.customer.entity.Customer;
import com.omnichannel.domain.customer.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class InstagramMessengerService {

    private final ChannelRepository channelRepository;
    private final CustomerRepository customerRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final RestTemplate restTemplate;
    private final ChatbotService chatbotService;
    private final AgentRoutingService agentRoutingService;

    @Value("${instagram.verify-token:omnichannel-verify-token}")
    private String verifyToken;

    // Instagram DMs use the same Graph API endpoint as Facebook Messenger
    private static final String IG_SEND_URL = "https://graph.facebook.com/v19.0/me/messages";

    public boolean verifyToken(String token) {
        return verifyToken.equals(token);
    }

    @Transactional
    public void processWebhook(FacebookWebhookRequest request) {
        if (!"instagram".equals(request.getObject())) return;

        for (FacebookWebhookRequest.Entry entry : request.getEntry()) {
            String igPageId = entry.getId();
            Channel channel = channelRepository.findByPageIdAndActiveTrue(igPageId).orElse(null);
            if (channel == null) {
                log.warn("No active Instagram channel found for pageId={}", igPageId);
                continue;
            }

            List<FacebookWebhookRequest.Messaging> messagingList = entry.getMessaging();
            if (messagingList == null) continue;

            for (FacebookWebhookRequest.Messaging msg : messagingList) {
                if (msg.getMessage() == null) continue;
                if (Boolean.TRUE.equals(msg.getMessage().getIsEcho())) continue;

                String igUserId = msg.getSender().getId();
                String text = msg.getMessage().getText();
                if (text == null || text.isBlank()) continue;

                handleIncomingMessage(channel, igUserId, text);
            }
        }
    }

    @Transactional
    public void handleIncomingMessage(Channel channel, String igUserId, String text) {
        Customer customer = customerRepository.findByExternalIdAndDeletedFalse(igUserId)
                .orElseGet(() -> {
                    String shortId = igUserId.substring(Math.max(0, igUserId.length() - 6));
                    Customer c = Customer.builder()
                            .fullName("Instagram User " + shortId)
                            .externalId(igUserId)
                            .source("INSTAGRAM")
                            .build();
                    return customerRepository.save(c);
                });

        Conversation conversation = conversationRepository
                .findFirstByCustomerIdAndChannelIdAndStatusNotAndDeletedFalse(
                        customer.getId(), channel.getId(), ConversationStatus.CLOSED)
                .orElseGet(() -> {
                    Conversation c = Conversation.builder()
                            .customer(customer)
                            .channel(channel)
                            .status(ConversationStatus.OPEN)
                            .priority("MEDIUM")
                            .subject("Instagram Direct")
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

        log.info("Instagram message from igUserId={} saved in conversation={}", igUserId, conversation.getId());

        String aiReply = chatbotService.processAutoReply(conversation, text);
        if (aiReply != null) {
            sendToInstagram(igUserId, channel.getAccessToken(), aiReply);
        }
    }

    public void sendToInstagram(String igUserId, String accessToken, String text) {
        try {
            String url = IG_SEND_URL + "?access_token=" + accessToken;
            Map<String, Object> body = new HashMap<>();
            body.put("recipient", Map.of("id", igUserId));
            body.put("message", Map.of("text", text));
            restTemplate.postForObject(url, body, Map.class);
            log.info("Sent reply to Instagram igUserId={}", igUserId);
        } catch (Exception e) {
            log.error("Failed to send message to Instagram igUserId={}: {}", igUserId, e.getMessage());
        }
    }
}
