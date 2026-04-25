package com.omnichannel.domain.conversation.entity;

import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "channels")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Channel extends BaseEntity {

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ChannelType type;

    @Column(length = 200)
    private String pageId;

    @Column(length = 200)
    private String accountId;

    @Column(length = 200)
    private String identifier;

    @Column(length = 1000)
    private String accessToken;

    @Column(length = 500)
    private String webhookUrl;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    @Column(columnDefinition = "jsonb")
    private String config;
}
