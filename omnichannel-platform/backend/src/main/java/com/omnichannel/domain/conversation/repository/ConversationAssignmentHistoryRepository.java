package com.omnichannel.domain.conversation.repository;

import com.omnichannel.domain.conversation.entity.ConversationAssignmentHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ConversationAssignmentHistoryRepository extends JpaRepository<ConversationAssignmentHistory, UUID> {

    /** Most recent open assignment for a conversation (no unassigned_at). */
    Optional<ConversationAssignmentHistory> findFirstByConversationIdAndUnassignedAtIsNullAndDeletedFalseOrderByAssignedAtDesc(UUID conversationId);

    /** Count resolved conversations per agent for a given channel type — used by predictive routing. */
    @Query("""
           SELECT h.agent.id, COUNT(h)
           FROM ConversationAssignmentHistory h
           JOIN h.conversation c
           WHERE c.channel.type = :channelType
             AND c.status = com.omnichannel.domain.conversation.entity.ConversationStatus.RESOLVED
             AND h.deleted = false
           GROUP BY h.agent.id
           """)
    List<Object[]> countResolvedByAgentForChannelType(@Param("channelType") com.omnichannel.domain.conversation.entity.ChannelType channelType);
}
