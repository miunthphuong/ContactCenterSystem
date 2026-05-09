package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.chatbot.service.ChatbotService;
import com.omnichannel.domain.conversation.dto.MessageDto;
import com.omnichannel.domain.conversation.dto.SmsWebhookRequest;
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

@Slf4j
@Service
@RequiredArgsConstructor
public class SmsMessengerService {

    private final ChannelRepository channelRepository;
    private final CustomerRepository customerRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final RestTemplate restTemplate;
    private final ChatbotService chatbotService;
    private final AgentRoutingService agentRoutingService;

    @Value("${sms.verify-token:omnichannel-sms-token}")
    private String verifyToken;

    @Value("${sms.twilio-account-sid:}")
    private String twilioAccountSid;

    @Value("${sms.twilio-auth-token:}")
    private String twilioAuthToken;

    public boolean verifyToken(String token) {
        return verifyToken.equals(token);
    }

    @Transactional
    public void processWebhook(SmsWebhookRequest request) {
        if (request.getFrom() == null || request.getBody() == null || request.getBody().isBlank()) return;

        String toPhone = request.getTo();
        Channel channel = null;
        if (toPhone != null) {
            channel = channelRepository.findByType(ChannelType.SMS).stream()
                    .filter(ch -> ch.isActive() && !ch.isDeleted())
                    .filter(ch -> toPhone.equals(ch.getIdentifier()))
                    .findFirst().orElse(null);
        }
        if (channel == null) {
            channel = channelRepository.findByType(ChannelType.SMS).stream()
                    .filter(Channel::isActive)
                    .filter(ch -> !ch.isDeleted())
                    .findFirst()
                    .orElse(null);
        }
        if (channel == null) {
            log.warn("No active SMS channel found for to={}", toPhone);
            return;
        }

        handleIncomingMessage(channel, request.getFrom(), request.getBody());
    }

    @Transactional
    public void handleIncomingMessage(Channel channel, String fromPhone, String text) {
        Customer customer = customerRepository.findByPhoneAndDeletedFalse(fromPhone)
                .map(existing -> {
                    if (existing.getExternalId() == null) {
                        existing.setExternalId(fromPhone);
                        return customerRepository.save(existing);
                    }
                    return existing;
                })
                .orElseGet(() -> customerRepository.findByExternalIdAndDeletedFalse(fromPhone)
                        .orElseGet(() -> {
                            Customer c = Customer.builder()
                                    .fullName("SMS " + fromPhone)
                                    .phone(fromPhone)
                                    .externalId(fromPhone)
                                    .source("SMS")
                                    .build();
                            return customerRepository.save(c);
                        }));

        Conversation conversation = conversationRepository
                .findFirstByCustomerIdAndChannelIdAndStatusNotAndDeletedFalse(
                        customer.getId(), channel.getId(), ConversationStatus.CLOSED)
                .orElseGet(() -> {
                    Conversation c = Conversation.builder()
                            .customer(customer)
                            .channel(channel)
                            .status(ConversationStatus.OPEN)
                            .priority("MEDIUM")
                            .subject("SMS")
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

        log.info("SMS from={} saved in conversation={}", fromPhone, conversation.getId());

        String aiReply = chatbotService.processAutoReply(conversation, text);
        if (aiReply != null) {
            sendSms(channel, fromPhone, aiReply);
        }
    }

    public void sendSms(Channel channel, String toPhone, String text) {
        if (!isBlank(twilioAccountSid) && !isBlank(twilioAuthToken)) {
            sendViaTwilio(channel, toPhone, text);
        } else {
            log.warn("SMS not sent: no SMS provider configured (set sms.twilio-account-sid and sms.twilio-auth-token)");
        }
    }

    private void sendViaTwilio(Channel channel, String toPhone, String text) {
        try {
            String fromPhone = channel.getIdentifier();
            String url = "https://api.twilio.com/2010-04-01/Accounts/" + twilioAccountSid + "/Messages.json";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            headers.setBasicAuth(twilioAccountSid, twilioAuthToken);

            MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("From", fromPhone);
            form.add("To", toPhone);
            form.add("Body", text);

            HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(form, headers);
            restTemplate.postForObject(url, entity, Object.class);
            log.info("SMS sent via Twilio to={}", toPhone);
        } catch (Exception e) {
            log.error("Failed to send SMS via Twilio to={}: {}", toPhone, e.getMessage());
        }
    }

    private boolean isBlank(String v) { return v == null || v.isBlank(); }
}
