package com.omnichannel.domain.conversation.repository;

import com.omnichannel.domain.conversation.entity.ChannelType;
import com.omnichannel.domain.conversation.entity.Conversation;
import com.omnichannel.domain.conversation.entity.ConversationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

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

    long countByAssignedAgentIdAndStatusAndDeletedFalse(UUID agentId, ConversationStatus status);

    long countByIsPinnedTrueAndDeletedFalse();

    Optional<Conversation> findFirstByCustomerIdAndChannelIdAndStatusNotAndDeletedFalse(
            UUID customerId, UUID channelId, ConversationStatus status);
}
