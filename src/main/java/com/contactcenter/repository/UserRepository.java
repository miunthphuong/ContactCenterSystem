package com.contactcenter.repository;

import com.contactcenter.entity.User;
import com.contactcenter.entity.UserRole;
import com.contactcenter.entity.UserStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository for User entity
 */
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsername(String username);

    Optional<User> findByEmail(String email);

    Optional<User> findByUsernameAndStatus(String username, UserStatus status);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    @Query("SELECT u FROM User u WHERE u.role = ?1 AND u.status = 'ACTIVE'")
    List<User> findAllByRoleAndActive(UserRole role);

    @Query("SELECT u FROM User u WHERE u.status = ?1 ORDER BY u.createdAt DESC")
    List<User> findByStatus(UserStatus status);

    @Query("SELECT COUNT(u) FROM User u WHERE u.role = ?1 AND u.status = 'ACTIVE'")
    long countActiveByRole(UserRole role);
}
