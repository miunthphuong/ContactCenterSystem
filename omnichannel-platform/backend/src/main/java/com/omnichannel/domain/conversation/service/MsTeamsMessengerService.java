package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.chatbot.service.ChatbotService;
import com.omnichannel.domain.conversation.dto.MessageDto;
import com.omnichannel.domain.conversation.dto.MsTeamsActivityRequest;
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
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class MsTeamsMessengerService {

    private final ChannelRepository channelRepository;
    private final CustomerRepository customerRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final RestTemplate restTemplate;
    private final ChatbotService chatbotService;
    private final AgentRoutingService agentRoutingService;

    private static final String TOKEN_URL =
            "https://login.microsoftonline.com/botframework.com/oauth2/v2.0/token";
    private static final String SCOPE = "https://api.botframework.com/.default";

    @Value("${msteams.app-id:}")
    private String defaultAppId;

    @Value("${msteams.app-password:}")
    private String defaultAppPassword;

    @Transactional
    public void processActivity(MsTeamsActivityRequest activity) {
        if (!"message".equals(activity.getType())) return;
        if (activity.getText() == null || activity.getText().isBlank()) return;
        if (activity.getFrom() == null || activity.getFrom().getId() == null) return;
        // Ignore bot-originated messages (bot IDs start with "28:")
        if (activity.getFrom().getId().startsWith("28:")) return;

        String userId   = activity.getFrom().getId();
        String userName = activity.getFrom().getName();
        if (userName == null || userName.isBlank()) userName = "Teams User";

        String conversationId = activity.getConversation() != null
                ? activity.getConversation().getId() : userId;
        String serviceUrl = activity.getServiceUrl();
        String text = activity.getText().trim();

        // Resolve channel — match on pageId (appId) or fall back to any active MS Teams channel
        String appIdHint = activity.getRecipient() != null ? activity.getRecipient().getId() : null;
        // Bot recipient IDs look like "28:<appId>" — strip prefix
        if (appIdHint != null && appIdHint.startsWith("28:")) {
            appIdHint = appIdHint.substring(3);
        }

        final String resolvedAppId = appIdHint;
        Channel channel = channelRepository.findByType(ChannelType.MS_TEAMS).stream()
                .filter(ch -> ch.isActive() && !ch.isDeleted())
                .filter(ch -> resolvedAppId == null || resolvedAppId.equals(ch.getPageId()))
                .findFirst()
                .orElseGet(() -> channelRepository.findByType(ChannelType.MS_TEAMS).stream()
                        .filter(Channel::isActive)
                        .filter(ch -> !ch.isDeleted())
                        .findFirst()
                        .orElse(null));

        if (channel == null) {
            log.warn("No active MS Teams channel found for appId={}", resolvedAppId);
            return;
        }

        // Store serviceUrl in channel config for replying (update only if changed)
        if (serviceUrl != null && !serviceUrl.equals(channel.getWebhookUrl())) {
            channel.setWebhookUrl(serviceUrl);
            channelRepository.save(channel);
        }

        handleIncomingMessage(channel, userId, conversationId, userName, text);
    }

    @Transactional
    public void handleIncomingMessage(Channel channel, String userId, String conversationId,
                                       String displayName, String text) {
        Customer customer = customerRepository.findByExternalIdAndDeletedFalse(userId)
                .orElseGet(() -> {
                    Customer c = Customer.builder()
                            .fullName(displayName)
                            .externalId(userId)
                            .source("MS_TEAMS")
                            .build();
                    return customerRepository.save(c);
                });

        if (displayName != null && !displayName.equals(customer.getFullName())
                && !customer.getFullName().startsWith("Teams User")) {
            customer.setFullName(displayName);
            customerRepository.save(customer);
        }

        // Use Teams conversationId as the key for conversation lookup (stored in externalId of conversation via subject)
        Conversation conversation = conversationRepository
                .findFirstByCustomerIdAndChannelIdAndStatusNotAndDeletedFalse(
                        customer.getId(), channel.getId(), ConversationStatus.CLOSED)
                .orElseGet(() -> {
                    Conversation c = Conversation.builder()
                            .customer(customer)
                            .channel(channel)
                            .status(ConversationStatus.OPEN)
                            .priority("MEDIUM")
                            .subject("MS Teams: " + conversationId)
                            .lastMessageAt(LocalDateTime.now())
                            .build();
                    return conversationRepository.save(c);
                });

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

        // Broadcast via WebSocket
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
            Map<String, Object> notif = new HashMap<>();
            notif.put("type", "NEW_MESSAGE");
            notif.put("message", customer.getFullName() + ": " + (text.length() > 60 ? text.substring(0, 57) + "..." : text));
            notif.put("conversationId", conversation.getId().toString());
            if (conversation.getAssignedAgent() != null) {
                messagingTemplate.convertAndSend("/queue/notifications/" + conversation.getAssignedAgent().getId(), notif);
            } else {
                messagingTemplate.convertAndSend("/topic/agent-notifications", notif);
            }
            log.info("MS Teams message from userId={} saved in conversation={} and broadcast to agents",
                    userId, conversation.getId());
        } catch (Exception e) {
            log.error("Failed to broadcast MS Teams message to agents: {}", e.getMessage(), e);
        }

        // Trigger chatbot auto-reply
        String aiReply = chatbotService.processAutoReply(conversation, text);
        if (aiReply != null) {
            log.info("MS Teams chatbot auto-reply generated for conversation={}", conversation.getId());
            // serviceUrl is stored in channel.webhookUrl after processActivity()
            sendReply(channel, conversationId, aiReply);
        }
    }

    /**
     * Sends a reply message back to MS Teams via the Bot Framework Connector REST API.
     */
    public void sendReply(Channel channel, String teamsConversationId, String text) {
        String serviceUrl = channel.getWebhookUrl();
        if (serviceUrl == null || serviceUrl.isBlank()) {
            log.warn("Cannot send MS Teams reply — serviceUrl not set on channel id={}", channel.getId());
            return;
        }

        String appId       = channel.getPageId() != null ? channel.getPageId() : defaultAppId;
        String appPassword = channel.getAccessToken() != null ? channel.getAccessToken() : defaultAppPassword;

        if (appId.isBlank() || appPassword.isBlank()) {
            log.warn("Cannot send MS Teams reply — App ID or App Password not configured");
            return;
        }

        try {
            String accessToken = fetchBotToken(appId, appPassword);
            String replyUrl = serviceUrl.replaceAll("/$", "")
                    + "/v3/conversations/" + teamsConversationId + "/activities";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(accessToken);

            Map<String, Object> body = new HashMap<>();
            body.put("type", "message");
            body.put("text", text);

            restTemplate.postForObject(replyUrl, new HttpEntity<>(body, headers), Map.class);
            log.info("Sent MS Teams reply to conversationId={}", teamsConversationId);
        } catch (Exception e) {
            log.error("Failed to send MS Teams reply to conversationId={}: {}", teamsConversationId, e.getMessage());
        }
    }

    private String fetchBotToken(String appId, String appPassword) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", appId);
        form.add("client_secret", appPassword);
        form.add("scope", SCOPE);

        Map<?, ?> response = restTemplate.postForObject(
                TOKEN_URL, new HttpEntity<>(form, headers), Map.class);

        if (response == null || !response.containsKey("access_token")) {
            throw new IllegalStateException("Failed to obtain Bot Framework access token");
        }
        return (String) response.get("access_token");
    }
}
