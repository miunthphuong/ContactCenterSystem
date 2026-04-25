package com.omnichannel.domain.loyalty.repository;

import com.omnichannel.domain.loyalty.entity.Voucher;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface VoucherRepository extends JpaRepository<Voucher, UUID> {

    Optional<Voucher> findByCode(String code);

    Optional<Voucher> findByCodeAndActiveTrue(String code);

    List<Voucher> findByCustomerIdAndActiveTrue(UUID customerId);

    List<Voucher> findByActiveTrueAndExpiresAtBefore(LocalDateTime time);
}
