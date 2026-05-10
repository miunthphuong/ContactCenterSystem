package com.omnichannel.domain.auth.repository;

import com.omnichannel.domain.auth.entity.UserPageAccess;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface UserPageAccessRepository extends JpaRepository<UserPageAccess, UUID> {
    List<UserPageAccess> findAllByUserIdAndDeletedFalse(UUID userId);
    boolean existsByUserIdAndDeletedFalse(UUID userId);
    void deleteAllByUserId(UUID userId);
}
