package com.omnichannel.domain.conversation.repository;

import com.omnichannel.domain.conversation.entity.Message;
import com.omnichannel.domain.conversation.entity.SenderType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface MessageRepository extends JpaRepository<Message, UUID> {

    List<Message> findByConversationIdOrderByCreatedAtAsc(UUID conversationId);

    List<Message> findTop10ByConversationIdOrderByCreatedAtDesc(UUID conversationId);

    Page<Message> findByConversationIdAndIsDeletedFalseOrderByCreatedAtDesc(UUID conversationId, Pageable pageable);

    long countByConversationIdAndIsReadFalseAndSenderTypeNot(UUID conversationId, SenderType senderType);

    @Modifying
    @Query("UPDATE Message m SET m.isRead = true WHERE m.conversation.id = :conversationId AND m.isRead = false AND m.senderType != :senderType")
    void markAllAsRead(@Param("conversationId") UUID conversationId, @Param("senderType") SenderType senderType);

    long countByCreatedAtAfter(LocalDateTime dateTime);

    List<Message> findTop1ByConversation_ChannelIdOrderByCreatedAtDesc(UUID channelId);
}
