package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.MessageDto;
import com.omnichannel.domain.conversation.dto.SendMessageRequest;
import com.omnichannel.domain.conversation.service.ConversationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;

@Slf4j
@Controller
@RequiredArgsConstructor
public class WebSocketController {

    private final ConversationService conversationService;
    private final SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/chat.send")
    public void sendMessage(@Payload SendMessageRequest request, Principal principal) {
        String senderEmail = principal != null ? principal.getName() : "anonymous";
        try {
            MessageDto messageDto = conversationService.sendMessage(request, senderEmail);
            messagingTemplate.convertAndSend(
                    "/topic/conversations/" + request.conversationId(),
                    messageDto
            );
            log.info("WebSocket message sent in conversation {}", request.conversationId());
        } catch (Exception e) {
            log.error("Error sending WebSocket message: {}", e.getMessage(), e);
        }
    }

    @MessageMapping("/chat.typing")
    public void handleTyping(@Payload Map<String, Object> payload, SimpMessageHeaderAccessor headerAccessor) {
        Object conversationId = payload.get("conversationId");
        Object senderName = payload.get("senderName");
        String sessionId = headerAccessor.getSessionId();

        Map<String, Object> typingEvent = Map.of(
                "type", "TYPING",
                "conversationId", conversationId != null ? conversationId : "",
                "senderName", senderName != null ? senderName : "Unknown",
                "sessionId", sessionId != null ? sessionId : ""
        );

        if (conversationId != null) {
            messagingTemplate.convertAndSend(
                    "/topic/conversations/" + conversationId + "/typing",
                    typingEvent
            );
        }
    }
}
