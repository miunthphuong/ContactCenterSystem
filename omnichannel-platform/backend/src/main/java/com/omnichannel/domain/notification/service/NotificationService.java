package com.omnichannel.domain.notification.service;

import com.omnichannel.domain.conversation.dto.ConversationDto;
import com.omnichannel.domain.ticket.dto.TicketDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final SimpMessagingTemplate messagingTemplate;

    /** Notify an agent that a conversation was assigned to them. */
    public void notifyAgentNewConversation(UUID agentId, ConversationDto conversation) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("type", "NEW_CONVERSATION");
        payload.put("message", "New conversation assigned to you");
        payload.put("conversationId", conversation.id().toString());
        messagingTemplate.convertAndSend("/queue/notifications/" + agentId, payload);
        log.info("Notified agent {} of new conversation {}", agentId, conversation.id());
    }

    /** Notify an agent that a ticket was assigned to them. */
    public void notifyAgentNewTicket(UUID agentId, TicketDto ticket) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("type", "NEW_TICKET");
        payload.put("message", "New ticket assigned: " + ticket.ticketNumber());
        payload.put("ticketId", ticket.id().toString());
        messagingTemplate.convertAndSend("/queue/notifications/" + agentId, payload);
        log.info("Notified agent {} of new ticket {}", agentId, ticket.id());
    }

    /** Notify an agent of a new inbound customer message in their conversation. */
    public void notifyAgentNewMessage(UUID agentId, UUID conversationId, String customerName, String content) {
        String preview = (content != null && content.length() > 60)
                ? content.substring(0, 57) + "..."
                : content;
        Map<String, Object> payload = new HashMap<>();
        payload.put("type", "NEW_MESSAGE");
        payload.put("message", customerName + ": " + (preview != null ? preview : "sent a message"));
        payload.put("conversationId", conversationId.toString());
        messagingTemplate.convertAndSend("/queue/notifications/" + agentId, payload);
        log.debug("Notified agent {} of new message in conversation {}", agentId, conversationId);
    }
}
