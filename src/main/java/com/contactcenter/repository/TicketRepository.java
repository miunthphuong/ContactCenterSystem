package com.contactcenter.repository;

import com.contactcenter.entity.Ticket;
import com.contactcenter.entity.TicketStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Repository for Ticket entity
 */
@Repository
public interface TicketRepository extends JpaRepository<Ticket, Long> {

    @Query("SELECT t FROM Ticket t WHERE t.customer.id = ?1 ORDER BY t.createdAt DESC")
    List<Ticket> findByCustomerId(Long customerId);

    @Query("SELECT t FROM Ticket t WHERE t.customer.id = ?1 ORDER BY t.createdAt DESC")
    Page<Ticket> findByCustomerId(Long customerId, Pageable pageable);

    @Query("SELECT t FROM Ticket t WHERE t.assignedAgent.id = ?1 AND t.status NOT IN ('CLOSED', 'RESOLVED')")
    List<Ticket> findOpenTicketsByAgentId(Long agentId);

    @Query("SELECT t FROM Ticket t WHERE t.assignedAgent.id = ?1 ORDER BY t.createdAt DESC")
    List<Ticket> findByAssignedAgentId(Long agentId);

    @Query("SELECT t FROM Ticket t WHERE t.status = ?1 ORDER BY t.createdAt DESC")
    List<Ticket> findByStatus(TicketStatus status);

    @Query("SELECT t FROM Ticket t WHERE t.status = ?1 ORDER BY t.createdAt DESC")
    Page<Ticket> findByStatus(TicketStatus status, Pageable pageable);

    @Query("SELECT t FROM Ticket t WHERE t.status IN ('OPEN', 'IN_PROGRESS') ORDER BY t.priority DESC, t.createdAt ASC")
    List<Ticket> findOpenTickets();

    @Query("SELECT COUNT(t) FROM Ticket t WHERE t.status = ?1")
    long countByStatus(TicketStatus status);

    @Query("SELECT t FROM Ticket t WHERE t.assignedAgent IS NULL AND t.status = 'OPEN' ORDER BY t.createdAt ASC")
    List<Ticket> findUnassignedOpenTickets();

    @Query("SELECT t FROM Ticket t WHERE t.createdAt BETWEEN ?1 AND ?2 ORDER BY t.createdAt DESC")
    List<Ticket> findByCreatedAtBetween(LocalDateTime startDate, LocalDateTime endDate);

    @Query("SELECT COUNT(t) FROM Ticket t WHERE t.customer.id = ?1")
    long countByCustomerId(Long customerId);

    @Query("SELECT COUNT(t) FROM Ticket t WHERE t.assignedAgent.id = ?1")
    long countByAssignedAgentId(Long agentId);

    List<Ticket> findByStatusOrderByCreatedAtDesc(TicketStatus status);
}
