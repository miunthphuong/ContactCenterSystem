package com.omnichannel.domain.notification.service;

import com.omnichannel.domain.conversation.dto.ConversationDto;
import com.omnichannel.domain.conversation.dto.MessageDto;
import com.omnichannel.domain.ticket.dto.TicketDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final SimpMessagingTemplate messagingTemplate;

    public void notifyAgentNewConversation(UUID agentId, ConversationDto conversation) {
        String destination = "/queue/agent/" + agentId + "/conversations";
        Map<String, Object> payload = Map.of(
                "type", "NEW_CONVERSATION",
                "conversation", conversation
        );
        messagingTemplate.convertAndSend(destination, payload);
        log.info("Notified agent {} of new conversation {}", agentId, conversation.id());
    }

    public void notifyAgentNewTicket(UUID agentId, TicketDto ticket) {
        String destination = "/queue/agent/" + agentId + "/tickets";
        Map<String, Object> payload = Map.of(
                "type", "NEW_TICKET",
                "ticket", ticket
        );
        messagingTemplate.convertAndSend(destination, payload);
        log.info("Notified agent {} of new ticket {}", agentId, ticket.id());
    }

    public void broadcastNewMessage(MessageDto message) {
        String destination = "/topic/conversations/" + message.conversationId();
        Map<String, Object> payload = Map.of(
                "type", "NEW_MESSAGE",
                "message", message
        );
        messagingTemplate.convertAndSend(destination, payload);
        log.info("Broadcast new message {} in conversation {}", message.id(), message.conversationId());
    }

    public void notifySupervisorEscalation(TicketDto ticket) {
        String destination = "/topic/supervisors/escalations";
        Map<String, Object> payload = Map.of(
                "type", "TICKET_ESCALATED",
                "ticket", ticket
        );
        messagingTemplate.convertAndSend(destination, payload);
        log.info("Broadcast escalation for ticket {}", ticket.ticketNumber());
    }
}
