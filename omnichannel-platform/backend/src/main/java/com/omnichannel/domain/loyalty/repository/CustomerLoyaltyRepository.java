package com.omnichannel.domain.loyalty.repository;

import com.omnichannel.domain.loyalty.entity.CustomerLoyalty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface CustomerLoyaltyRepository extends JpaRepository<CustomerLoyalty, UUID> {

    Optional<CustomerLoyalty> findByCustomerId(UUID customerId);

    Optional<CustomerLoyalty> findByCustomerIdAndProgramId(UUID customerId, UUID programId);

    boolean existsByCustomerIdAndProgramId(UUID customerId, UUID programId);
}
