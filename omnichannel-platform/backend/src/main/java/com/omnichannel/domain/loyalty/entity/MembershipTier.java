package com.omnichannel.domain.loyalty.entity;

import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "membership_tiers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MembershipTier extends BaseEntity {

    @Column(nullable = false, length = 50)
    private String name;

    @Column(nullable = false)
    private int minPoints;

    @Column(nullable = false)
    private int maxPoints;

    @Column(columnDefinition = "text")
    private String benefits;

    @Column(length = 20)
    private String badgeColor;

    @Column(nullable = false)
    @Builder.Default
    private int sortOrder = 0;
}
