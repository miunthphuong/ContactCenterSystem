package com.omnichannel.domain.customer.repository;

import com.omnichannel.domain.customer.entity.CustomerTag;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface CustomerTagRepository extends JpaRepository<CustomerTag, UUID> {
}
