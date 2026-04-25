package com.omnichannel.domain.survey.entity;

import com.omnichannel.domain.conversation.entity.ChannelType;
import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "surveys")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Survey extends BaseEntity {

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private SurveyType type = SurveyType.CSAT;

    private UUID conversationId;

    private UUID ticketId;

    private UUID agentId;

    private UUID customerId;

    @Column(nullable = false)
    private int rating;

    @Column(columnDefinition = "text")
    private String feedback;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private ChannelType channel;

    @Column(length = 100)
    private String sessionId;
}
