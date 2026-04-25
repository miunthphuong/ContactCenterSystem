package com.omnichannel.domain.customer.entity;

import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "customers", indexes = {
        @Index(name = "idx_customers_phone", columnList = "phone"),
        @Index(name = "idx_customers_email", columnList = "email")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Customer extends BaseEntity {

    @Column(length = 20)
    private String phone;

    @Column(length = 150)
    private String email;

    @Column(nullable = false, length = 150)
    private String fullName;

    @Column(length = 500)
    private String avatar;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    @Builder.Default
    private Gender gender = Gender.UNKNOWN;

    private LocalDate birthday;

    @Column(length = 500)
    private String address;

    @Column(length = 100)
    private String city;

    @Column(length = 10)
    @Builder.Default
    private String country = "VN";

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    @Builder.Default
    private MemberRank memberRank = MemberRank.NONE;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    @Builder.Default
    private CustomerStage stage = CustomerStage.NEW;

    @Column(nullable = false)
    @Builder.Default
    private Long totalPoints = 0L;

    @Column(nullable = false, precision = 18, scale = 2)
    @Builder.Default
    private BigDecimal lifetimeValue = BigDecimal.ZERO;

    @Column(columnDefinition = "text")
    private String notes;

    @Column(length = 50)
    private String source;

    @Column(length = 100)
    private String externalId;

    @OneToMany(mappedBy = "customer", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    @Builder.Default
    private List<CustomerTag> tags = new ArrayList<>();
}
