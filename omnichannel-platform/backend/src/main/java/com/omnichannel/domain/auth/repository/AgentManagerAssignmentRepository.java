package com.omnichannel.domain.auth.repository;

import com.omnichannel.domain.auth.entity.AgentManagerAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AgentManagerAssignmentRepository extends JpaRepository<AgentManagerAssignment, UUID> {

    List<AgentManagerAssignment> findAllByAgentIdAndDeletedFalseOrderByAssignedFromDesc(UUID agentId);

    List<AgentManagerAssignment> findAllByManagerIdAndDeletedFalseOrderByAssignedFromDesc(UUID managerId);

    @Query("SELECT a FROM AgentManagerAssignment a WHERE a.agentId = :agentId AND a.assignedTo IS NULL AND a.deleted = false")
    Optional<AgentManagerAssignment> findCurrentAssignmentByAgentId(@Param("agentId") UUID agentId);

    @Query("SELECT a FROM AgentManagerAssignment a WHERE a.agentId = :agentId " +
           "AND a.assignedFrom <= :date AND (a.assignedTo IS NULL OR a.assignedTo > :date) " +
           "AND a.deleted = false")
    Optional<AgentManagerAssignment> findAssignmentAtDate(@Param("agentId") UUID agentId, @Param("date") LocalDateTime date);

    @Query("SELECT a FROM AgentManagerAssignment a WHERE a.managerId = :managerId " +
           "AND a.assignedTo IS NULL AND a.deleted = false")
    List<AgentManagerAssignment> findActiveAgentsByManagerId(@Param("managerId") UUID managerId);
}
