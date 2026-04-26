package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.chatbot.service.ChatbotService;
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

    @Value("${instagram.verify-token:omnichannel-verify-token}")
    private String verifyToken;

    private static final String IG_SEND_URL = "https://graph.facebook.com/v19.0/me/messages"; // Instagram Graph API endpoint

    public boolean verifyToken(String token) {
        return verifyToken.equals(token);
    }

    // Đăng bài lên Instagram
    public void postToInstagram(String accessToken, String imageUrl, String caption) {
        // TODO: Gọi Instagram Graph API để đăng bài
        log.info("Post to Instagram: {} - {}", imageUrl, caption);
    }

    // Lấy thông tin người dùng Instagram
    public Object getInstagramUserInfo(String accessToken, String igUserId) {
        // TODO: Gọi Instagram Graph API để lấy thông tin user
        log.info("Get Instagram user info: {}", igUserId);
        return null;
    }

    @Transactional
    public void processWebhook(Object request) {
        // TODO: Parse Instagram webhook payload and handle messages
        log.info("Received Instagram webhook payload: {}", request);
        // Ví dụ: parse JSON, lấy IG userId, text, channel, gọi handleIncomingMessage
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
                            .subject("Instagram Messenger")
                            .lastMessageAt(java.time.LocalDateTime.now())
                            .build();
                    return conversationRepository.save(c);
                });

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
        conversation.setLastMessageAt(java.time.LocalDateTime.now());
        conversation.setUnreadCount(conversation.getUnreadCount() + 1);
        conversationRepository.save(conversation);

        // Broadcast to agents via WebSocket
        // (Có thể dùng MessageDto tương tự Facebook)
        log.info("Instagram message from user {} saved in conversation {}", igUserId, conversation.getId());

        // TODO: Trigger chatbot auto-reply nếu cần
    }

    public void sendToInstagram(String igUserId, String accessToken, String text) {
        try {
            String url = IG_SEND_URL + "?access_token=" + accessToken;
            java.util.Map<String, Object> body = new java.util.HashMap<>();
            body.put("recipient", java.util.Map.of("id", igUserId));
            body.put("message", java.util.Map.of("text", text));
            restTemplate.postForObject(url, body, java.util.Map.class);
            log.info("Sent reply to Instagram user {}", igUserId);
        } catch (Exception e) {
            log.error("Failed to send message to Instagram user {}: {}", igUserId, e.getMessage());
        }
    }
}
