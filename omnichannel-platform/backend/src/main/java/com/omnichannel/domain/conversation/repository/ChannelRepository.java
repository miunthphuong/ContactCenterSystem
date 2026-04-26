package com.omnichannel.domain.conversation.repository;

import com.omnichannel.domain.conversation.entity.Channel;
import com.omnichannel.domain.conversation.entity.ChannelType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ChannelRepository extends JpaRepository<Channel, UUID> {

    List<Channel> findByDeletedFalse();

    List<Channel> findByActiveTrue();

    List<Channel> findByType(ChannelType type);

    Optional<Channel> findByTypeAndActiveTrue(ChannelType type);

    Optional<Channel> findByPageIdAndActiveTrue(String pageId);
}
