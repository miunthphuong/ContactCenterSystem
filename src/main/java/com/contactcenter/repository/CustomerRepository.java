package com.contactcenter.repository;

import com.contactcenter.entity.Customer;
import com.contactcenter.entity.CustomerStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository for Customer entity
 */
@Repository
public interface CustomerRepository extends JpaRepository<Customer, Long> {

    Optional<Customer> findByPhone(String phone);

    Optional<Customer> findByEmail(String email);

    @Query("SELECT c FROM Customer c WHERE c.status = ?1 ORDER BY c.createdAt DESC")
    List<Customer> findByStatus(CustomerStatus status);

    @Query("SELECT c FROM Customer c WHERE c.name LIKE %?1% AND c.status = 'ACTIVE'")
    List<Customer> searchByNameActive(String name);

    @Query("SELECT c FROM Customer c WHERE c.phone LIKE %?1%")
    List<Customer> searchByPhone(String phone);

    @Query("SELECT COUNT(c) FROM Customer c WHERE c.status = 'ACTIVE'")
    long countActive();

    List<Customer> findByStatusOrderByCreatedAtDesc(CustomerStatus status);

    boolean existsByPhone(String phone);

    boolean existsByEmail(String email);
}
