package com.omnichannel.domain.auth.repository;

import com.omnichannel.domain.auth.entity.UserHistoryEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface UserHistoryEntryRepository extends JpaRepository<UserHistoryEntry, UUID> {

    List<UserHistoryEntry> findAllByUserIdAndDeletedFalseOrderByCreatedAtDesc(UUID userId);
}