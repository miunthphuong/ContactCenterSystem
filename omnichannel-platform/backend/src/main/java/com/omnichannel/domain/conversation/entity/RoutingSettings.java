package com.omnichannel.domain.conversation.entity;

import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "routing_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoutingSettings extends BaseEntity {

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private RoutingType routingType = RoutingType.ROUND_ROBIN;

    @Column(nullable = false)
    @Builder.Default
    private boolean enabled = true;

    /** Tracks the last agent assigned in Round Robin to continue the cycle. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "last_assigned_agent_id")
    private User lastAssignedAgent;
}
