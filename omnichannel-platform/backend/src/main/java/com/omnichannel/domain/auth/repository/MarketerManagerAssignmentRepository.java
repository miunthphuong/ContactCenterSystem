package com.omnichannel.domain.auth.repository;

import com.omnichannel.domain.auth.entity.MarketerManagerAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MarketerManagerAssignmentRepository extends JpaRepository<MarketerManagerAssignment, UUID> {

    List<MarketerManagerAssignment> findAllByMarketerIdAndDeletedFalseOrderByAssignedFromDesc(UUID marketerId);

    List<MarketerManagerAssignment> findAllByManagerIdAndDeletedFalseOrderByAssignedFromDesc(UUID managerId);

    @Query("SELECT m FROM MarketerManagerAssignment m WHERE m.marketerId = :marketerId AND m.assignedTo IS NULL AND m.deleted = false")
    Optional<MarketerManagerAssignment> findCurrentAssignmentByMarketerId(@Param("marketerId") UUID marketerId);

    @Query("SELECT m FROM MarketerManagerAssignment m WHERE m.marketerId = :marketerId " +
           "AND m.assignedFrom <= :date AND (m.assignedTo IS NULL OR m.assignedTo > :date) " +
           "AND m.deleted = false")
    Optional<MarketerManagerAssignment> findAssignmentAtDate(@Param("marketerId") UUID marketerId, @Param("date") LocalDateTime date);

    @Query("SELECT m FROM MarketerManagerAssignment m WHERE m.managerId = :managerId " +
           "AND m.assignedTo IS NULL AND m.deleted = false")
    List<MarketerManagerAssignment> findActiveMarketersByManagerId(@Param("managerId") UUID managerId);
}
