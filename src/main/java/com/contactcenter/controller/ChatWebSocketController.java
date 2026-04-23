package com.contactcenter.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Slf4j
@Controller
@RequiredArgsConstructor
public class ChatWebSocketController {
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Handle chat messages sent to /app/chat
     */
    @MessageMapping("/chat")
    public void handleChatMessage(@Payload String message, SimpMessageHeaderAccessor headerAccessor) {
        String username = (String) headerAccessor.getSessionAttributes().get("username");
        log.info("Received chat message from {}: {}", username, message);
        // Broadcast to all agents (example: /user/queue/messages)
        messagingTemplate.convertAndSend("/user/queue/messages", message);
    }

    /**
     * Broadcast message to a specific agent
     */
    @MessageMapping("/chat/agent/{agentId}")
    public void sendToAgent(@DestinationVariable String agentId, @Payload String message) {
        log.info("Broadcasting message to agent {}: {}", agentId, message);
        messagingTemplate.convertAndSendToUser(agentId, "/queue/messages", message);
    }
}
