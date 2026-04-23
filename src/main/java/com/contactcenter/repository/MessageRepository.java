package com.contactcenter.repository;

import com.contactcenter.entity.Message;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository for Message entity
 */
@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    @Query("SELECT m FROM Message m WHERE m.ticket.id = ?1 ORDER BY m.createdAt DESC")
    List<Message> findByTicketId(Long ticketId);

    @Query("SELECT m FROM Message m WHERE m.ticket.id = ?1 ORDER BY m.createdAt DESC")
    Page<Message> findByTicketId(Long ticketId, Pageable pageable);

    @Query("SELECT m FROM Message m WHERE m.ticket.id = ?1 ORDER BY m.createdAt ASC")
    List<Message> findConversationHistory(Long ticketId);

    @Query("SELECT m FROM Message m WHERE m.sender.id = ?1 ORDER BY m.createdAt DESC")
    List<Message> findBySenderId(Long senderId);

    @Query("SELECT COUNT(m) FROM Message m WHERE m.ticket.id = ?1 AND m.isRead = false")
    long countUnreadByTicketId(Long ticketId);

    @Query("SELECT m FROM Message m WHERE m.ticket.id = ?1 AND m.isRead = false")
    List<Message> findUnreadByTicketId(Long ticketId);

    @Query("SELECT m FROM Message m WHERE m.createdAt BETWEEN ?1 AND ?2 ORDER BY m.createdAt DESC")
    List<Message> findByCreatedAtBetween(LocalDateTime startDate, LocalDateTime endDate);

    @Query("SELECT COUNT(m) FROM Message m WHERE m.ticket.id = ?1")
    long countByTicketId(Long ticketId);

    @Query("SELECT m FROM Message m WHERE m.ticket.id = ?1 ORDER BY m.createdAt DESC LIMIT 1")
    Message findLatestMessageByTicketId(Long ticketId);
}
