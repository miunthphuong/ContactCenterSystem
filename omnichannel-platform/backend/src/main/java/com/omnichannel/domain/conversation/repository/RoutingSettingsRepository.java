package com.omnichannel.domain.conversation.repository;

import com.omnichannel.domain.conversation.entity.RoutingSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface RoutingSettingsRepository extends JpaRepository<RoutingSettings, UUID> {

    Optional<RoutingSettings> findFirstByDeletedFalse();
}
