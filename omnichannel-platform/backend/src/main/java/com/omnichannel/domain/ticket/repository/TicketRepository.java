package com.omnichannel.domain.ticket.repository;

import com.omnichannel.domain.ticket.entity.Ticket;
import com.omnichannel.domain.ticket.entity.TicketStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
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

    long countByStatus(TicketStatus status);

    List<Ticket> findBySlaDueAtBeforeAndStatusNotIn(LocalDateTime time, List<TicketStatus> statuses);
}
