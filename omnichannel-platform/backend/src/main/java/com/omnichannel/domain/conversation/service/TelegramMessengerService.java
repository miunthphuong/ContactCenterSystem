package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.chatbot.service.ChatbotService;
import com.omnichannel.domain.conversation.dto.MessageDto;
import com.omnichannel.domain.conversation.dto.TelegramWebhookRequest;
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
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class TelegramMessengerService {

    private final ChannelRepository channelRepository;
    private final CustomerRepository customerRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final RestTemplate restTemplate;
    private final ChatbotService chatbotService;
    private final AgentRoutingService agentRoutingService;

    @Value("${telegram.verify-token:omnichannel-telegram-token}")
    private String verifyToken;

    private static final String TG_SEND_URL = "https://api.telegram.org/bot%s/sendMessage";

    public boolean verifyToken(String token) {
        return verifyToken.equals(token);
    }

    @Transactional
    public void processWebhook(String botToken, TelegramWebhookRequest request) {
        TelegramWebhookRequest.TelegramMessage msg =
                request.getMessage() != null ? request.getMessage() : request.getEditedMessage();
        if (msg == null || msg.getText() == null || msg.getText().isBlank()) return;
        if (msg.getFrom() == null || Boolean.TRUE.equals(msg.getFrom().getIsBot())) return;

        // Find channel by bot token stored in accessToken field
        Channel channel = channelRepository.findByType(ChannelType.TELEGRAM).stream()
                .filter(ch -> ch.isActive() && !ch.isDeleted())
                .filter(ch -> botToken.equals(ch.getAccessToken()))
                .findFirst()
                .orElse(null);

        if (channel == null) {
            log.warn("No active Telegram channel found for botToken");
            return;
        }

        String chatId = String.valueOf(msg.getChat().getId());
        String userId = String.valueOf(msg.getFrom().getId());
        String firstName = msg.getFrom().getFirstName();
        String lastName = msg.getFrom().getLastName();
        String displayName = ((firstName != null ? firstName : "") + " " + (lastName != null ? lastName : "")).trim();
        if (displayName.isBlank()) displayName = "Telegram User " + userId;

        handleIncomingMessage(channel, chatId, userId, displayName, msg.getText());
    }

    @Transactional
    public void handleIncomingMessage(Channel channel, String chatId, String userId, String displayName, String text) {
        Customer customer = customerRepository.findByExternalIdAndDeletedFalse(userId)
                .orElseGet(() -> {
                    Customer c = Customer.builder()
                            .fullName(displayName)
                            .externalId(userId)
                            .source("TELEGRAM")
                            .build();
                    return customerRepository.save(c);
                });

        if (!displayName.equals(customer.getFullName()) && !displayName.startsWith("Telegram User")) {
            customer.setFullName(displayName);
            customerRepository.save(customer);
        }

        // Use chatId as identifier (could differ from userId for group chats)
        Conversation conversation = conversationRepository
                .findFirstByCustomerIdAndChannelIdAndStatusNotAndDeletedFalse(
                        customer.getId(), channel.getId(), ConversationStatus.CLOSED)
                .orElseGet(() -> {
                    Conversation c = Conversation.builder()
                            .customer(customer)
                            .channel(channel)
                            .status(ConversationStatus.OPEN)
                            .priority("MEDIUM")
                            .subject("Telegram")
                            .lastMessageAt(LocalDateTime.now())
                            .build();
                    return conversationRepository.save(c);
                });

        // Auto-assign to an agent via configured routing strategy
        agentRoutingService.autoAssignIfUnassigned(conversation);

        // Store chatId in customer externalId so we can reply
        if (!chatId.equals(customer.getExternalId())) {
            customer.setExternalId(chatId);
            customerRepository.save(customer);
        }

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

        log.info("Telegram message from chatId={} saved in conversation={}", chatId, conversation.getId());

        String aiReply = chatbotService.processAutoReply(conversation, text);
        if (aiReply != null) {
            sendToTelegram(channel.getAccessToken(), chatId, aiReply);
        }
    }

    public void sendToTelegram(String botToken, String chatId, String text) {
        try {
            String url = String.format(TG_SEND_URL, botToken);
            Map<String, Object> body = Map.of("chat_id", chatId, "text", text);
            restTemplate.postForObject(url, body, Map.class);
            log.info("Sent Telegram reply to chatId={}", chatId);
        } catch (Exception e) {
            log.error("Failed to send Telegram message to chatId={}: {}", chatId, e.getMessage());
        }
    }
}
