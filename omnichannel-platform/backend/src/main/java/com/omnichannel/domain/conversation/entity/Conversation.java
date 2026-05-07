package com.omnichannel.domain.conversation.entity;

import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.customer.entity.Customer;
import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "conversations", indexes = {
        @Index(name = "idx_conv_customer_id", columnList = "customer_id"),
        @Index(name = "idx_conv_agent_id", columnList = "assigned_agent_id"),
        @Index(name = "idx_conv_status", columnList = "status")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Conversation extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "channel_id")
    private Channel channel;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_agent_id")
    private User assignedAgent;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private ConversationStatus status = ConversationStatus.OPEN;

    @Column(length = 10)
    @Builder.Default
    private String priority = "MEDIUM";

    @Column(length = 500)
    private String subject;

    @Column(columnDefinition = "text")
    private String lastMessageContent;

    private LocalDateTime lastMessageAt;

    @Column(nullable = false)
    @Builder.Default
    private int unreadCount = 0;

    @Column(nullable = false)
    @Builder.Default
    private boolean isPinned = false;

    @OneToMany(mappedBy = "conversation", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @Builder.Default
    private List<Message> messages = new ArrayList<>();
}
