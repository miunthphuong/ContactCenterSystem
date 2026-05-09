package com.omnichannel.domain.conversation.entity;

import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "conversation_assignment_history", indexes = {
        @Index(name = "idx_cah_conversation_id", columnList = "conversation_id"),
        @Index(name = "idx_cah_agent_id", columnList = "agent_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ConversationAssignmentHistory extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "conversation_id", nullable = false)
    private Conversation conversation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agent_id", nullable = false)
    private User agent;

    /** Who triggered the assignment: null = auto-routing system */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_by_id")
    private User assignedBy;

    /** AUTO or MANUAL */
    @Column(nullable = false, length = 20)
    @Builder.Default
    private String assignmentMethod = "AUTO";

    @Column(nullable = false)
    @Builder.Default
    private LocalDateTime assignedAt = LocalDateTime.now();

    /** Set when the agent is replaced by another. */
    private LocalDateTime unassignedAt;
}
