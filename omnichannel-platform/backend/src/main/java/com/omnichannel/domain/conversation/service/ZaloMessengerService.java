package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.chatbot.service.ChatbotService;
import com.omnichannel.domain.conversation.dto.ZaloWebhookRequest;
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
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class ZaloMessengerService {
    private final ChannelRepository channelRepository;
    private final CustomerRepository customerRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final RestTemplate restTemplate;
    private final ChatbotService chatbotService;
    private final AgentRoutingService agentRoutingService;

    @Value("${zalo.verify-token:omnichannel-zalo-token}")
    private String verifyToken;

    public boolean verifyToken(String token) {
        return verifyToken.equals(token);
    }

    @Transactional
    public void processWebhook(ZaloWebhookRequest request) {
        if (request.getEvents() == null) return;
        for (ZaloWebhookRequest.Event event : request.getEvents()) {
            if (!"message".equals(event.getType())) continue;
            ZaloWebhookRequest.Sender sender = event.getSender();
            ZaloWebhookRequest.Message message = event.getMessage();
            if (sender == null || message == null || message.getText() == null) continue;

            // Find the channel by appId (stored in pageId field)
            Channel channel = channelRepository.findByPageIdAndActiveTrue(request.getAppId()).orElse(null);
            if (channel == null) {
                log.warn("No active Zalo channel found for appId={}", request.getAppId());
                continue;
            }

            String zaloId = sender.getId();
            String senderName = sender.getName() != null ? sender.getName() : "Zalo User";
            String text = message.getText();
            handleIncomingMessage(channel, zaloId, senderName, text);
        }
    }

    @Transactional
    public void handleIncomingMessage(Channel channel, String zaloId, String senderName, String text) {
        Customer customer = customerRepository.findByExternalIdAndDeletedFalse(zaloId)
                .orElseGet(() -> customerRepository.findByPhoneAndDeletedFalse(zaloId)
                        .map(existing -> {
                            existing.setExternalId(zaloId);
                            return customerRepository.save(existing);
                        })
                        .orElseGet(() -> {
                            Customer c = Customer.builder()
                                    .fullName(senderName)
                                    .phone(zaloId)
                                    .externalId(zaloId)
                                    .source("ZALO")
                                    .build();
                            return customerRepository.save(c);
                        }));

        if (senderName != null && !senderName.startsWith("Zalo User")
                && customer.getFullName().startsWith("Zalo User")) {
            customer.setFullName(senderName);
            customerRepository.save(customer);
        }

        Conversation conversation = conversationRepository
                .findFirstByCustomerIdAndChannelIdAndStatusNotAndDeletedFalse(
                        customer.getId(), channel.getId(), ConversationStatus.CLOSED)
                .orElseGet(() -> {
                    Conversation c = Conversation.builder()
                            .customer(customer)
                            .channel(channel)
                            .status(ConversationStatus.OPEN)
                            .priority("MEDIUM")
                            .subject("Zalo")
                            .lastMessageAt(LocalDateTime.now())
                            .build();
                    return conversationRepository.save(c);
                });

        // Auto-assign to an agent via configured routing strategy
        agentRoutingService.autoAssignIfUnassigned(conversation);

        Message msg = Message.builder()
                .conversation(conversation)
                .senderType(SenderType.CUSTOMER)
                .senderId(customer.getId())
                .senderName(customer.getFullName())
                .senderAvatar(customer.getAvatar())
                .messageType(MessageType.TEXT)
                .content(text)
                .build();
        msg = messageRepository.save(msg);

        conversation.setLastMessageContent(text);
        conversation.setLastMessageAt(LocalDateTime.now());
        conversation.setUnreadCount(conversation.getUnreadCount() + 1);
        conversationRepository.save(conversation);

        MessageDto dto = new MessageDto(
                msg.getId(),
                conversation.getId(),
                SenderType.CUSTOMER,
                customer.getId(),
                customer.getFullName(),
                customer.getAvatar(),
                MessageType.TEXT,
                text,
                null, null, null,
                false, false, null,
                msg.getCreatedAt()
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
        log.info("Zalo message from zaloId={} saved in conversation={}", zaloId, conversation.getId());

        String aiReply = chatbotService.processAutoReply(conversation, text);
        if (aiReply != null) {
            sendToZalo(channel.getPageId(), channel.getAccessToken(), zaloId, aiReply);
        }
    }

    public void sendToZalo(String appId, String accessToken, String toZaloId, String text) {
        try {
            String url = "https://openapi.zalo.me/v2.0/oa/message";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(accessToken);
            Map<String, Object> body = new HashMap<>();
            body.put("recipient", Map.of("user_id", toZaloId));
            body.put("message", Map.of("text", text));
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            restTemplate.postForObject(url, entity, Map.class);
            log.info("Sent Zalo reply to user_id={}", toZaloId);
        } catch (Exception e) {
            log.error("Failed to send Zalo message to user_id={}: {}", toZaloId, e.getMessage());
        }
    }
}
