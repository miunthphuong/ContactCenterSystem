package com.omnichannel.domain.customer.repository;

import com.omnichannel.domain.customer.entity.Customer;
import com.omnichannel.domain.customer.entity.CustomerStage;
import com.omnichannel.domain.customer.entity.MemberRank;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, UUID> {

    Page<Customer> findAllByDeletedFalse(Pageable pageable);

    Optional<Customer> findByPhoneAndDeletedFalse(String phone);

    Optional<Customer> findByEmailAndDeletedFalse(String email);

    @Query(value = "SELECT c.* FROM customer c WHERE c.deleted = false AND " +
            "unaccent(lower(c.full_name)) LIKE unaccent(lower(CONCAT('%', :name, '%')))", 
            nativeQuery = true)
    Page<Customer> findByFullNameContainingIgnoreCaseAndDeletedFalse(@Param("name") String name, Pageable pageable);

    @Query(value = "SELECT c.* FROM customer c WHERE c.deleted = false AND (" +
            "unaccent(lower(c.full_name)) LIKE unaccent(lower(CONCAT('%', :q, '%'))) OR " +
            "c.phone LIKE CONCAT('%', :q, '%') OR " +
            "unaccent(lower(c.email)) LIKE unaccent(lower(CONCAT('%', :q, '%'))))", 
            nativeQuery = true)
    Page<Customer> searchByQuery(@Param("q") String q, Pageable pageable);

    List<Customer> findByStageAndDeletedFalse(CustomerStage stage);

    List<Customer> findByMemberRankAndDeletedFalse(MemberRank rank);

    Optional<Customer> findByExternalIdAndDeletedFalse(String externalId);

    long countByDeletedFalse();

    long countByStageAndDeletedFalse(CustomerStage stage);
}
