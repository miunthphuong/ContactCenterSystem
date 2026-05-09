package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.chatbot.service.ChatbotService;
import com.omnichannel.domain.conversation.dto.EmailWebhookRequest;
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
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailMessengerService {

    private final ChannelRepository channelRepository;
    private final CustomerRepository customerRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final RestTemplate restTemplate;
    private final ChatbotService chatbotService;
    private final AgentRoutingService agentRoutingService;

    @Value("${email.verify-token:omnichannel-email-token}")
    private String verifyToken;

    @Value("${email.mailgun-api-key:}")
    private String mailgunApiKey;

    @Value("${email.mailgun-domain:}")
    private String mailgunDomain;

    public boolean verifyToken(String token) {
        return verifyToken.equals(token);
    }

    @Transactional
    public void processWebhook(EmailWebhookRequest request) {
        if (request.getFrom() == null || request.getFrom().isBlank()) return;

        String bodyText = request.getBodyText();
        if (bodyText == null || bodyText.isBlank()) {
            // Fallback: strip HTML tags
            bodyText = request.getBodyHtml() != null
                    ? request.getBodyHtml().replaceAll("<[^>]+>", " ").trim()
                    : "";
        }
        if (bodyText.isBlank()) {
            log.warn("Received email with empty body from {}", request.getFrom());
            return;
        }

        // Find channel by recipient email (stored as identifier)
        String toEmail = request.getTo();
        Channel channel = null;
        if (toEmail != null) {
            channel = channelRepository.findByType(ChannelType.EMAIL).stream()
                    .filter(ch -> ch.isActive() && !ch.isDeleted())
                    .filter(ch -> toEmail.equalsIgnoreCase(ch.getIdentifier()))
                    .findFirst().orElse(null);
        }
        if (channel == null) {
            // Fallback: first active EMAIL channel
            channel = channelRepository.findByType(ChannelType.EMAIL).stream()
                    .filter(Channel::isActive)
                    .filter(ch -> !ch.isDeleted())
                    .findFirst()
                    .orElse(null);
        }
        if (channel == null) {
            log.warn("No active Email channel found for to={}", toEmail);
            return;
        }

        handleIncomingEmail(channel, request.getFrom(), request.getFromName(), request.getSubject(), bodyText);
    }

    @Transactional
    public void handleIncomingEmail(Channel channel, String fromEmail, String fromName, String subject, String body) {
        String displayName = (fromName != null && !fromName.isBlank()) ? fromName : fromEmail;

        Customer customer = customerRepository.findByEmailAndDeletedFalse(fromEmail)
                .orElseGet(() -> customerRepository.findByExternalIdAndDeletedFalse(fromEmail)
                        .orElseGet(() -> {
                            Customer c = Customer.builder()
                                    .fullName(displayName)
                                    .email(fromEmail)
                                    .externalId(fromEmail)
                                    .source("EMAIL")
                                    .build();
                            return customerRepository.save(c);
                        }));

        // Update externalId to email for reply routing
        if (customer.getExternalId() == null || !fromEmail.equals(customer.getExternalId())) {
            customer.setExternalId(fromEmail);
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
                            .subject(subject != null ? subject : "Email")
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
                .content(body)
                .build();
        message = messageRepository.save(message);

        conversation.setLastMessageContent(body);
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
                body,
                null, null, null,
                false, false, null,
                message.getCreatedAt()
        );
        messagingTemplate.convertAndSend("/topic/conversations/" + conversation.getId(), dto);

        // Notify agent of new customer message
        java.util.Map<String, Object> notif = new java.util.HashMap<>();
        notif.put("type", "NEW_MESSAGE");
        notif.put("message", customer.getFullName() + ": " + (body.length() > 60 ? body.substring(0, 57) + "..." : body));
        notif.put("conversationId", conversation.getId().toString());
        if (conversation.getAssignedAgent() != null) {
            messagingTemplate.convertAndSend("/queue/notifications/" + conversation.getAssignedAgent().getId(), notif);
        } else {
            messagingTemplate.convertAndSend("/topic/agent-notifications", notif);
        }

        log.info("Email from={} saved in conversation={}", fromEmail, conversation.getId());

        String aiReply = chatbotService.processAutoReply(conversation, body);
        if (aiReply != null) {
            sendEmail(channel, fromEmail, "Re: " + (subject != null ? subject : "Support"), aiReply);
        }
    }

    public void sendEmail(Channel channel, String toEmail, String subject, String body) {
        if (!isBlank(mailgunApiKey) && !isBlank(mailgunDomain)) {
            sendViaMailgun(channel, toEmail, subject, body);
        } else {
            log.warn("Email not sent: no email provider configured (set email.mailgun-api-key and email.mailgun-domain)");
        }
    }

    private void sendViaMailgun(Channel channel, String toEmail, String subject, String body) {
        try {
            String fromEmail = channel.getIdentifier() != null ? channel.getIdentifier() : "support@" + mailgunDomain;
            String url = "https://api.mailgun.net/v3/" + mailgunDomain + "/messages";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            headers.setBasicAuth("api", mailgunApiKey);

            MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("from", fromEmail);
            form.add("to", toEmail);
            form.add("subject", subject);
            form.add("text", body);

            HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(form, headers);
            restTemplate.postForObject(url, entity, Object.class);
            log.info("Email sent via Mailgun to={}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send email via Mailgun to={}: {}", toEmail, e.getMessage());
        }
    }

    private boolean isBlank(String v) { return v == null || v.isBlank(); }
}
