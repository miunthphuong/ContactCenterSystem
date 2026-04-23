package com.contactcenter.listener;

import com.contactcenter.service.ActiveAgentTracker;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

@Slf4j
@Component
@RequiredArgsConstructor
public class WebSocketEventListener {
    private final ActiveAgentTracker activeAgentTracker;

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String agentId = headerAccessor.getNativeHeader("agentId") != null ?
                headerAccessor.getNativeHeader("agentId").get(0) : null;
        if (agentId != null) {
            activeAgentTracker.agentConnected(agentId);
        }
        log.info("WebSocket connected: {}", agentId);
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String agentId = headerAccessor.getSessionAttributes() != null ?
                (String) headerAccessor.getSessionAttributes().get("agentId") : null;
        if (agentId != null) {
            activeAgentTracker.agentDisconnected(agentId);
        }
        log.info("WebSocket disconnected: {}", agentId);
    }
}
