package com.omnichannel.domain.auth.entity;

import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(
        name = "user_page_access",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_user_page_access", columnNames = {"user_id", "feature_key"})
        },
        indexes = {
                @Index(name = "idx_user_page_access_user_id", columnList = "user_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserPageAccess extends BaseEntity {

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "feature_key", nullable = false, length = 50)
    private FeatureKey featureKey;

    @Column(name = "can_view", nullable = false)
    @Builder.Default
    private boolean canView = false;

    @Column(name = "can_create", nullable = false)
    @Builder.Default
    private boolean canCreate = false;

    @Column(name = "can_update", nullable = false)
    @Builder.Default
    private boolean canUpdate = false;

    @Column(name = "can_delete", nullable = false)
    @Builder.Default
    private boolean canDelete = false;
}
