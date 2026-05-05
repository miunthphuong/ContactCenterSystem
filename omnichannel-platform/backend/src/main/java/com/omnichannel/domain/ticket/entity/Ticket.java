package com.omnichannel.domain.ticket.entity;

import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.conversation.entity.Channel;
import com.omnichannel.domain.conversation.entity.Conversation;
import com.omnichannel.domain.customer.entity.Customer;
import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "tickets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ticket extends BaseEntity {

    @Column(unique = true, nullable = false, length = 30)
    private String ticketNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_agent_id")
    private User assignedAgent;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "channel_id")
    private Channel channel;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "ticket_conversations",
            joinColumns = @JoinColumn(name = "ticket_id"),
            inverseJoinColumns = @JoinColumn(name = "conversation_id")
    )
    @Builder.Default
    private List<Conversation> conversations = new ArrayList<>();

    @Column(nullable = false, length = 500)
    private String title;

    @Column(columnDefinition = "text")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private TicketStatus status = TicketStatus.OPEN;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    @Builder.Default
    private TicketPriority priority = TicketPriority.MEDIUM;

    @Column(length = 100)
    private String category;

    @Column(length = 100)
    private String subCategory;

    private LocalDateTime slaDueAt;

    private LocalDateTime resolvedAt;

    private LocalDateTime closedAt;

    @Column(nullable = false)
    @Builder.Default
    private int reopenCount = 0;

    @OneToMany(mappedBy = "ticket", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    @Builder.Default
    private List<TicketComment> comments = new ArrayList<>();
}
