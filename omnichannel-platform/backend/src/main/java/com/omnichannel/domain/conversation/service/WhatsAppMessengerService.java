package com.omnichannel.domain.conversation.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.omnichannel.domain.chatbot.service.ChatbotService;
import com.omnichannel.domain.conversation.dto.WhatsAppWebhookRequest;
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
public class WhatsAppMessengerService {

    private final ChannelRepository channelRepository;
    private final CustomerRepository customerRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final RestTemplate restTemplate;
    private final ChatbotService chatbotService;
    private final ObjectMapper objectMapper;
    private final AgentRoutingService agentRoutingService;

    @Value("${whatsapp.verify-token:omnichannel-whatsapp-token}")
    private String verifyToken;

    private static final String WA_SEND_URL = "https://graph.facebook.com/v19.0/%s/messages";

    public boolean verifyToken(String token) {
        if (token == null || token.isBlank()) {
            return false;
        }

        if (verifyToken.equals(token)) {
            return true;
        }

        return channelRepository.findByType(ChannelType.WHATSAPP).stream()
                .filter(ch -> ch.isActive() && !ch.isDeleted())
                .map(Channel::getConfig)
                .map(this::extractVerifyToken)
                .anyMatch(token::equals);
    }

    private String extractVerifyToken(String rawConfig) {
        if (rawConfig == null || rawConfig.isBlank()) {
            return null;
        }
        try {
            JsonNode root = objectMapper.readTree(rawConfig);
            String token = root.path("verifyToken").asText(null);
            return (token == null || token.isBlank()) ? null : token;
        } catch (Exception e) {
            log.debug("Invalid channel config JSON for WhatsApp token parsing: {}", e.getMessage());
            return null;
        }
    }

    @Transactional
    public void processWebhook(WhatsAppWebhookRequest request) {
        if (!"whatsapp_business_account".equals(request.getObject())) return;

        for (WhatsAppWebhookRequest.Entry entry : request.getEntry()) {
            if (entry.getChanges() == null) continue;

            for (WhatsAppWebhookRequest.Change change : entry.getChanges()) {
                if (!"messages".equals(change.getField())) continue;

                WhatsAppWebhookRequest.Value value = change.getValue();
                if (value == null || value.getMessages() == null) continue;

                String phoneNumberId = value.getMetadata() != null
                        ? value.getMetadata().getPhoneNumberId() : null;
                if (phoneNumberId == null) continue;

                // Find the channel by phone number ID (stored in pageId field)
                Channel channel = channelRepository.findByPageIdAndActiveTrue(phoneNumberId)
                        .orElseGet(() -> channelRepository.findByType(ChannelType.WHATSAPP).stream()
                                .filter(Channel::isActive)
                                .filter(ch -> !ch.isDeleted())
                                .findFirst()
                                .orElse(null));
                if (channel == null) {
                    log.warn("No active WhatsApp channel found for phoneNumberId={}", phoneNumberId);
                    continue;
                }

                // Build a name map from contacts for this batch
                Map<String, String> nameByPhone = new HashMap<>();
                if (value.getContacts() != null) {
                    for (WhatsAppWebhookRequest.Contact c : value.getContacts()) {
                        if (c.getWaId() != null && c.getProfile() != null) {
                            nameByPhone.put(c.getWaId(), c.getProfile().getName());
                        }
                    }
                }

                for (WhatsAppWebhookRequest.Message msg : value.getMessages()) {
                    if (!"text".equals(msg.getType())) continue;
                    if (msg.getText() == null || msg.getText().getBody() == null) continue;

                    String waId = msg.getFrom();
                    String text = msg.getText().getBody();
                    String senderName = nameByPhone.getOrDefault(waId, "WhatsApp User");

                    handleIncomingMessage(channel, waId, senderName, text);
                }
            }
        }
    }

    @Transactional
    public void handleIncomingMessage(Channel channel, String waId, String senderName, String text) {
        // Find by externalId (waId) first, then by phone number
        Customer customer = customerRepository.findByExternalIdAndDeletedFalse(waId)
                .orElseGet(() -> customerRepository.findByPhoneAndDeletedFalse(waId)
                        .map(existing -> {
                            existing.setExternalId(waId);
                            return customerRepository.save(existing);
                        })
                        .orElseGet(() -> {
                            Customer c = Customer.builder()
                                    .fullName(senderName)
                                    .phone(waId)
                                    .externalId(waId)
                                    .source("WHATSAPP")
                                    .build();
                            return customerRepository.save(c);
                        }));

        // Update name if we got a real name from WhatsApp
        if (senderName != null && !senderName.startsWith("WhatsApp User")
                && customer.getFullName().startsWith("WhatsApp User")) {
            customer.setFullName(senderName);
            customerRepository.save(customer);
        }

        // Find open/in-progress conversation or create new one
        Conversation conversation = conversationRepository
                .findFirstByCustomerIdAndChannelIdAndStatusNotAndDeletedFalse(
                        customer.getId(), channel.getId(), ConversationStatus.CLOSED)
                .orElseGet(() -> {
                    Conversation c = Conversation.builder()
                            .customer(customer)
                            .channel(channel)
                            .status(ConversationStatus.OPEN)
                            .priority("MEDIUM")
                            .subject("WhatsApp")
                            .lastMessageAt(LocalDateTime.now())
                            .build();
                    return conversationRepository.save(c);
                });

        // Auto-assign to an agent via configured routing strategy
        agentRoutingService.autoAssignIfUnassigned(conversation);

        // Save incoming message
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

        // Update conversation metadata
        conversation.setLastMessageContent(text);
        conversation.setLastMessageAt(LocalDateTime.now());
        conversation.setUnreadCount(conversation.getUnreadCount() + 1);
        conversationRepository.save(conversation);

        // Broadcast to agents via WebSocket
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
        try {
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
            log.info("WhatsApp message from waId={} saved in conversation={} and broadcast to agents", waId, conversation.getId());
        } catch (Exception e) {
            log.error("Failed to broadcast WhatsApp message to agents: {}", e.getMessage(), e);
        }

        // Trigger chatbot auto-reply
        String aiReply = chatbotService.processAutoReply(conversation, text);
        if (aiReply != null) {
            log.info("WhatsApp chatbot auto-reply generated for conversation={}, sending to phone={}", conversation.getId(), waId);
            sendToWhatsApp(channel.getPageId(), channel.getAccessToken(), waId, aiReply);
        } else {
            log.debug("WhatsApp chatbot auto-reply disabled or AI key not configured for conversation={}", conversation.getId());
        }
    }

    public void sendToWhatsApp(String phoneNumberId, String accessToken, String toPhone, String text) {
        try {
            String url = String.format(WA_SEND_URL, phoneNumberId);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(accessToken);

            Map<String, Object> body = new HashMap<>();
            body.put("messaging_product", "whatsapp");
            body.put("recipient_type", "individual");
            body.put("to", toPhone);
            body.put("type", "text");
            body.put("text", Map.of("preview_url", false, "body", text));

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            restTemplate.postForObject(url, entity, Map.class);
            log.info("Sent WhatsApp reply to phone={}", toPhone);
        } catch (Exception e) {
            log.error("Failed to send WhatsApp message to phone={}: {}", toPhone, e.getMessage());
        }
    }
}
