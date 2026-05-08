package com.omnichannel.domain.auth.entity;

import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "user_history_entries", indexes = {
    @Index(name = "idx_user_history_entries_user", columnList = "user_id"),
    @Index(name = "idx_user_history_entries_type", columnList = "change_type"),
    @Index(name = "idx_user_history_entries_created", columnList = "created_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserHistoryEntry extends BaseEntity {

    @Column(nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserHistoryType changeType;

    @Column(length = 100)
    private String previousValue;

    @Column(nullable = false, length = 100)
    private String newValue;
}