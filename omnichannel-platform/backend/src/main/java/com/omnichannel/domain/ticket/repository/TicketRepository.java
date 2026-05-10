package com.omnichannel.domain.ticket.repository;

import com.omnichannel.domain.ticket.entity.Ticket;
import com.omnichannel.domain.ticket.entity.TicketStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, UUID> {

    Page<Ticket> findAllByDeletedFalse(Pageable pageable);

    Page<Ticket> findByAssignedAgentIdAndDeletedFalse(UUID agentId, Pageable pageable);

    Page<Ticket> findByStatusAndDeletedFalse(TicketStatus status, Pageable pageable);

    Page<Ticket> findByCustomerIdAndDeletedFalse(UUID customerId, Pageable pageable);

    Page<Ticket> findByStatusAndCustomerIdAndDeletedFalse(TicketStatus status, UUID customerId, Pageable pageable);

    Optional<Ticket> findByTicketNumber(String ticketNumber);

    /** @deprecated Use countByStatusAndDeletedFalse to exclude soft-deleted tickets */
    @Deprecated
    long countByStatus(TicketStatus status);

    long countByStatusAndDeletedFalse(TicketStatus status);

    long countByDeletedFalse();

    @Query(value = "SELECT DATE(created_at) as date, COUNT(*) as cnt FROM tickets WHERE deleted = false AND created_at >= :from AND created_at <= :to GROUP BY DATE(created_at) ORDER BY DATE(created_at)", nativeQuery = true)
    List<Object[]> countDailyByCreatedAtBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    List<Ticket> findBySlaDueAtBeforeAndStatusNotIn(LocalDateTime time, List<TicketStatus> statuses);
}
