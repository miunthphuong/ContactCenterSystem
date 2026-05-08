package com.omnichannel.domain.auth.entity;

import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "agent_manager_assignments", indexes = {
    @Index(name = "idx_agent_manager_assignments_agent", columnList = "agent_id"),
    @Index(name = "idx_agent_manager_assignments_manager", columnList = "manager_id"),
    @Index(name = "idx_agent_manager_assignments_period", columnList = "assigned_from, assigned_to")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AgentManagerAssignment extends BaseEntity {

    @Column(nullable = false)
    private UUID agentId;

    @Column(nullable = false)
    private UUID managerId;

    @Column(nullable = false)
    private LocalDateTime assignedFrom;

    private LocalDateTime assignedTo;

    @Column(length = 500)
    private String reason;

    @Override
    public String toString() {
        return "AgentManagerAssignment{" +
                "agentId=" + agentId +
                ", managerId=" + managerId +
                ", assignedFrom=" + assignedFrom +
                ", assignedTo=" + assignedTo +
                ", reason='" + reason + '\'' +
                '}';
    }
}
