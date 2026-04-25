package com.omnichannel.domain.loyalty.repository;

import com.omnichannel.domain.loyalty.entity.LoyaltyProgram;
import com.omnichannel.domain.loyalty.entity.LoyaltyStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface LoyaltyProgramRepository extends JpaRepository<LoyaltyProgram, UUID> {

    List<LoyaltyProgram> findByStatus(LoyaltyStatus status);

    List<LoyaltyProgram> findAllByDeletedFalse();
}
