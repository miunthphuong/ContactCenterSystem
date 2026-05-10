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
public class FacebookMessengerService {

    private final ChannelRepository channelRepository;
    private final CustomerRepository customerRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final RestTemplate restTemplate;
    private final ChatbotService chatbotService;
    private final AgentRoutingService agentRoutingService;

    @Value("${facebook.verify-token:omnichannel-verify-token}")
    private String verifyToken;

    private static final String FB_SEND_URL = "https://graph.facebook.com/v19.0/me/messages";

    public boolean verifyToken(String token) {
        return verifyToken.equals(token);
    }

    @Transactional
    public void processWebhook(FacebookWebhookRequest request) {
        if (!"page".equals(request.getObject())) return;

        for (FacebookWebhookRequest.Entry entry : request.getEntry()) {
            String pageId = entry.getId();
            Channel channel = channelRepository.findByPageIdAndActiveTrue(pageId).orElse(null);
            if (channel == null) {
                log.warn("No active Facebook channel found for pageId={}", pageId);
                continue;
            }

            List<FacebookWebhookRequest.Messaging> messagingList = entry.getMessaging();
            if (messagingList == null) continue;

            for (FacebookWebhookRequest.Messaging msg : messagingList) {
                if (msg.getMessage() == null) continue;
                // Skip echo messages (sent by the page itself via another app)
                if (Boolean.TRUE.equals(msg.getMessage().getIsEcho())) continue;

                String psid = msg.getSender().getId();
                String text = msg.getMessage().getText();

                if (text == null || text.isBlank()) continue;

                handleIncomingMessage(channel, psid, text);
            }
        }
    }

    @Transactional
    public void handleIncomingMessage(Channel channel, String psid, String text) {
        // Find or create customer by PSID (stored as externalId)
        Customer customer = customerRepository.findByExternalIdAndDeletedFalse(psid)
                .orElseGet(() -> {
                    Customer c = Customer.builder()
                            .fullName("Facebook User " + psid.substring(Math.max(0, psid.length() - 6)))
                            .externalId(psid)
                            .source("FACEBOOK")
                            .build();
                    return customerRepository.save(c);
                });

        // Update profile if still using default name or missing avatar
        boolean needsProfileUpdate = customer.getFullName() == null
                || customer.getFullName().startsWith("Facebook User ")
                || customer.getAvatar() == null;
        if (needsProfileUpdate) {
            // Try direct profile endpoint first
            FacebookUserProfile profile = fetchUserProfile(psid, channel.getAccessToken());
            // Fallback: try Conversations API if direct profile fails or has no name
            if (profile == null || profile.name == null) {
                profile = fetchUserProfileViaConversation(psid, channel.getPageId(), channel.getAccessToken());
            }
            if (profile != null) {
                if (profile.name != null) customer.setFullName(profile.name);
                if (profile.profilePic != null) customer.setAvatar(profile.profilePic);
                if (profile.email != null && customer.getEmail() == null) customer.setEmail(profile.email);
                customerRepository.save(customer);
                log.info("Updated Facebook customer profile: PSID={} name={}", psid, profile.name);
            }
        }

        // Find existing open/in-progress conversation or create a new one
        Conversation conversation = conversationRepository
                .findFirstByCustomerIdAndChannelIdAndStatusNotAndDeletedFalse(
                        customer.getId(), channel.getId(), ConversationStatus.CLOSED)
                .orElseGet(() -> {
                    Conversation c = Conversation.builder()
                            .customer(customer)
                            .channel(channel)
                            .status(ConversationStatus.OPEN)
                            .priority("MEDIUM")
                            .subject("Facebook Messenger")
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

        log.info("Facebook message from PSID={} saved in conversation={}", psid, conversation.getId());

        // Trigger chatbot auto-reply
        String aiReply = chatbotService.processAutoReply(conversation, text);
        if (aiReply != null) {
            sendToFacebook(psid, channel.getAccessToken(), aiReply);
        }
    }

    public void sendToFacebook(String psid, String accessToken, String text) {
        try {
            String url = FB_SEND_URL + "?access_token=" + accessToken;
            Map<String, Object> body = new HashMap<>();
            body.put("recipient", Map.of("id", psid));
            body.put("message", Map.of("text", text));
            restTemplate.postForObject(url, body, Map.class);
            log.info("Sent reply to Facebook PSID={}", psid);
        } catch (Exception e) {
            log.error("Failed to send message to Facebook PSID={}: {}", psid, e.getMessage());
        }
    }

    private FacebookUserProfile fetchUserProfile(String psid, String accessToken) {
        try {
            // Remove 'email' – not available via Messenger Graph API without special permissions
            String url = "https://graph.facebook.com/v19.0/" + psid
                    + "?fields=name,first_name,last_name,profile_pic&access_token=" + accessToken;
            Map<?, ?> response = restTemplate.getForObject(url, Map.class);
            if (response == null) return null;
            FacebookUserProfile profile = new FacebookUserProfile();
            profile.name = (String) response.get("name");
            profile.firstName = (String) response.get("first_name");
            profile.lastName = (String) response.get("last_name");
            profile.profilePic = (String) response.get("profile_pic");
            log.info("Fetched Facebook profile for PSID={}: name={}", psid, profile.name);
            return profile;
        } catch (Exception e) {
            log.warn("Could not fetch Facebook profile for PSID={}: {}", psid, e.getMessage());
            return null;
        }
    }

    /**
     * Fallback: get user name from the Page Conversations API participants list.
     * Requires pages_messaging + pages_read_engagement permissions.
     */
    @SuppressWarnings("unchecked")
    private FacebookUserProfile fetchUserProfileViaConversation(String psid, String pageId, String accessToken) {
        try {
            String url = "https://graph.facebook.com/v19.0/" + pageId
                    + "/conversations?user_id=" + psid
                    + "&fields=participants&access_token=" + accessToken;
            Map<?, ?> response = restTemplate.getForObject(url, Map.class);
            if (response == null) return null;

            List<?> data = (List<?>) response.get("data");
            if (data == null || data.isEmpty()) return null;

            Map<?, ?> conversation = (Map<?, ?>) data.get(0);
            Map<?, ?> participants = (Map<?, ?>) conversation.get("participants");
            if (participants == null) return null;

            List<?> participantList = (List<?>) participants.get("data");
            if (participantList == null) return null;

            for (Object p : participantList) {
                Map<?, ?> participant = (Map<?, ?>) p;
                String id = (String) participant.get("id");
                // Skip the page itself – we want the user's participant entry
                if (pageId.equals(id)) continue;
                FacebookUserProfile profile = new FacebookUserProfile();
                profile.name = (String) participant.get("name");
                profile.email = (String) participant.get("email");
                log.info("Fetched Facebook profile via Conversations API for PSID={}: name={}", psid, profile.name);
                return profile;
            }
        } catch (Exception e) {
            log.warn("Could not fetch Facebook profile via Conversations API for PSID={}: {}", psid, e.getMessage());
        }
        return null;
    }

    private static class FacebookUserProfile {
        String name;
        String firstName;
        String lastName;
        String profilePic;
        String email;
    }
}
