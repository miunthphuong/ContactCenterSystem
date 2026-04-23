package com.contactcenter.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
public class AgentStatusService {
    private final Map<Long, AgentStatus> agentStatusMap = new ConcurrentHashMap<>();

    public AgentStatus getStatus(Long agentId) {
        return agentStatusMap.getOrDefault(agentId, AgentStatus.AVAILABLE);
    }

    public void updateAgentStatus(Long agentId, AgentStatus status) {
        agentStatusMap.put(agentId, status);
        log.info("Agent {} status updated to {}", agentId, status);
    }

    public Map<Long, AgentStatus> getAllAgentStatuses() {
        return agentStatusMap;
    }

    public enum AgentStatus {
        AVAILABLE, BUSY, OFFLINE
    }
}
