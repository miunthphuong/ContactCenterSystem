package com.omnichannel.domain.loyalty.entity;

import com.omnichannel.domain.customer.entity.Customer;
import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "customer_loyalty")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CustomerLoyalty extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "loyalty_program_id", nullable = false)
    private LoyaltyProgram program;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "current_tier_id")
    private MembershipTier currentTier;

    @Column(nullable = false)
    @Builder.Default
    private int currentPoints = 0;

    @Column(nullable = false)
    @Builder.Default
    private int totalEarnedPoints = 0;

    @Column(nullable = false)
    @Builder.Default
    private int totalRedeemedPoints = 0;

    @Column(nullable = false)
    @Builder.Default
    private LocalDateTime joinedAt = LocalDateTime.now();
}
