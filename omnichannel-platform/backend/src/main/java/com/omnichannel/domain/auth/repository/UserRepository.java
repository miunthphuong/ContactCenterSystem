package com.omnichannel.domain.auth.repository;

import com.omnichannel.domain.auth.entity.Role;
import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.auth.entity.UserStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmailAndDeletedFalse(String email);

    boolean existsByEmail(String email);

    Page<User> findAllByDeletedFalse(Pageable pageable);

    Page<User> findAllByRoleAndDeletedFalse(Role role, Pageable pageable);

    Page<User> findAllByIdInAndDeletedFalse(java.util.List<UUID> ids, Pageable pageable);

    List<User> findAllByStatusAndDeletedFalse(UserStatus status);

    List<User> findAllByRoleAndStatusAndDeletedFalse(Role role, UserStatus status);
}
