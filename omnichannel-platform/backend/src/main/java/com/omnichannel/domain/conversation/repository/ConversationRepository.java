package com.omnichannel.domain.conversation.repository;

import com.omnichannel.domain.conversation.entity.ChannelType;
import com.omnichannel.domain.conversation.entity.Conversation;
import com.omnichannel.domain.conversation.entity.ConversationStatus;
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
public interface ConversationRepository extends JpaRepository<Conversation, UUID> {

    Page<Conversation> findAllByDeletedFalse(Pageable pageable);

    Page<Conversation> findByAssignedAgentIdAndDeletedFalse(UUID agentId, Pageable pageable);

    Page<Conversation> findByStatusAndDeletedFalse(ConversationStatus status, Pageable pageable);

    Page<Conversation> findByStatusAndChannelTypeAndDeletedFalse(ConversationStatus status, ChannelType type, Pageable pageable);

    Page<Conversation> findByCustomerIdAndDeletedFalse(UUID customerId, Pageable pageable);

    Page<Conversation> findByChannelTypeAndDeletedFalse(ChannelType type, Pageable pageable);

    long countByStatusAndDeletedFalse(ConversationStatus status);

    long countByDeletedFalse();

    long countByChannel_IdAndStatusAndDeletedFalse(UUID channelId, ConversationStatus status);

    long countByAssignedAgentIdAndStatusAndDeletedFalse(UUID agentId, ConversationStatus status);

    long countByIsPinnedTrueAndDeletedFalse();

    Optional<Conversation> findFirstByCustomerIdAndChannelIdAndStatusNotAndDeletedFalse(
            UUID customerId, UUID channelId, ConversationStatus status);

    /** Count by channel type for channel distribution report */
    @Query(value = "SELECT c.channel.type, COUNT(c) FROM Conversation c WHERE c.deleted = false AND c.channel IS NOT NULL GROUP BY c.channel.type")
    List<Object[]> countByChannelTypeGrouped();

    /** Daily conversation counts within a date range */
    @Query(value = "SELECT DATE(created_at) as date, COUNT(*) as cnt FROM conversations WHERE deleted = false AND created_at >= :from AND created_at <= :to GROUP BY DATE(created_at) ORDER BY DATE(created_at)", nativeQuery = true)
    List<Object[]> countDailyByCreatedAtBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    /** Daily resolved conversation counts within a date range */
    @Query(value = "SELECT DATE(created_at) as date, COUNT(*) as cnt FROM conversations WHERE deleted = false AND status = 'RESOLVED' AND created_at >= :from AND created_at <= :to GROUP BY DATE(created_at) ORDER BY DATE(created_at)", nativeQuery = true)
    List<Object[]> countDailyResolvedByCreatedAtBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    /** Count active (non-closed/resolved) conversations per agent — for Most Idle routing. */
    @Query("""
            SELECT c.assignedAgent.id, COUNT(c)
            FROM Conversation c
            WHERE c.assignedAgent IS NOT NULL
              AND c.status NOT IN (
                  com.omnichannel.domain.conversation.entity.ConversationStatus.CLOSED,
                  com.omnichannel.domain.conversation.entity.ConversationStatus.RESOLVED
              )
              AND c.deleted = false
            GROUP BY c.assignedAgent.id
            """)
    java.util.List<Object[]> countActiveConversationsByAgent();

    /** For role-aware filtering: agent sees only their conversations. */
    Page<Conversation> findByAssignedAgentIdAndStatusAndDeletedFalse(UUID agentId, ConversationStatus status, Pageable pageable);

    Page<Conversation> findByAssignedAgentIdAndChannelTypeAndDeletedFalse(UUID agentId, ChannelType type, Pageable pageable);

    Page<Conversation> findByAssignedAgentIdAndStatusAndChannelTypeAndDeletedFalse(UUID agentId, ConversationStatus status, ChannelType type, Pageable pageable);

    /** For manager-scoped filtering: manager sees only their agents' conversations. */
    Page<Conversation> findByAssignedAgentIdInAndDeletedFalse(List<UUID> agentIds, Pageable pageable);

    Page<Conversation> findByAssignedAgentIdInAndStatusAndDeletedFalse(List<UUID> agentIds, ConversationStatus status, Pageable pageable);

    Page<Conversation> findByAssignedAgentIdInAndChannelTypeAndDeletedFalse(List<UUID> agentIds, ChannelType type, Pageable pageable);

    Page<Conversation> findByAssignedAgentIdInAndStatusAndChannelTypeAndDeletedFalse(List<UUID> agentIds, ConversationStatus status, ChannelType type, Pageable pageable);
}
