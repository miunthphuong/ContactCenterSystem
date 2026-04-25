package com.omnichannel.domain.loyalty.repository;

import com.omnichannel.domain.loyalty.entity.PointTransaction;
import com.omnichannel.domain.loyalty.entity.PointTransactionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PointTransactionRepository extends JpaRepository<PointTransaction, UUID> {

    List<PointTransaction> findByCustomerIdOrderByCreatedAtDesc(UUID customerId);

    Page<PointTransaction> findByCustomerIdOrderByCreatedAtDesc(UUID customerId, Pageable pageable);

    List<PointTransaction> findByCustomerIdAndType(UUID customerId, PointTransactionType type);
}
