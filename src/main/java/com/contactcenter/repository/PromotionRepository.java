package com.contactcenter.repository;

import com.contactcenter.entity.Promotion;
import com.contactcenter.entity.PromotionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * Repository for Promotion entity
 */
@Repository
public interface PromotionRepository extends JpaRepository<Promotion, Long> {

    Optional<Promotion> findByCode(String code);

    @Query("SELECT p FROM Promotion p WHERE p.status = ?1 ORDER BY p.validFrom DESC")
    List<Promotion> findByStatus(PromotionStatus status);

    @Query("SELECT p FROM Promotion p WHERE p.status = 'ACTIVE' AND p.isActive = true ORDER BY p.validFrom DESC")
    List<Promotion> findAllActive();

    @Query("SELECT p FROM Promotion p WHERE CURRENT_DATE BETWEEN p.validFrom AND p.validTo " +
           "AND p.status = 'ACTIVE' AND p.isActive = true ORDER BY p.validFrom DESC")
    List<Promotion> findValidPromotions();

    @Query("SELECT p FROM Promotion p WHERE p.validFrom <= ?1 AND p.validTo >= ?1 " +
           "AND p.status = 'ACTIVE' AND p.isActive = true")
    List<Promotion> findValidPromotionsByDate(LocalDate date);

    @Query("SELECT p FROM Promotion p WHERE p.status = 'EXPIRED' AND p.validTo < CURRENT_DATE")
    List<Promotion> findExpiredPromotions();

    @Query("SELECT p FROM Promotion p WHERE p.maxUsageCount > 0 AND p.usageCount >= p.maxUsageCount")
    List<Promotion> findExhaustedPromotions();

    @Query("SELECT COUNT(p) FROM Promotion p WHERE p.status = 'ACTIVE' AND p.isActive = true")
    long countActive();

    boolean existsByCode(String code);

    @Query("SELECT p FROM Promotion p WHERE p.name LIKE %?1% ORDER BY p.validFrom DESC")
    List<Promotion> searchByName(String name);
}
