package com.contactcenter.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Service;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
public class ActiveAgentTracker {
    private final Set<String> activeAgents = ConcurrentHashMap.newKeySet();

    public void agentConnected(String agentId) {
        activeAgents.add(agentId);
        log.info("Agent connected: {} ({} online)", agentId, activeAgents.size());
    }

    public void agentDisconnected(String agentId) {
        activeAgents.remove(agentId);
        log.info("Agent disconnected: {} ({} online)", agentId, activeAgents.size());
    }

    public Set<String> getActiveAgents() {
        return activeAgents;
    }
}
