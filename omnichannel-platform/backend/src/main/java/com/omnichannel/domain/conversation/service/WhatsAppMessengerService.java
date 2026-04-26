package com.omnichannel.domain.conversation.service;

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
import java.util.List;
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

    @Value("${facebook.verify-token:omnichannel-verify-token}")
    private String verifyToken;

    private static final String WA_SEND_URL = "https://graph.facebook.com/v19.0/%s/messages";

    public boolean verifyToken(String token) {
        return verifyToken.equals(token);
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
                Channel channel = channelRepository.findByPageIdAndActiveTrue(phoneNumberId).orElse(null);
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
        messagingTemplate.convertAndSend("/topic/conversations/" + conversation.getId(), dto);

        log.info("WhatsApp message from waId={} saved in conversation={}", waId, conversation.getId());

        // Trigger chatbot auto-reply
        String aiReply = chatbotService.processAutoReply(conversation, text);
        if (aiReply != null) {
            sendToWhatsApp(channel.getPageId(), channel.getAccessToken(), waId, aiReply);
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
