package com.omnichannel.domain.auth.repository;

import com.omnichannel.domain.auth.entity.FeatureKey;
import com.omnichannel.domain.auth.entity.Role;
import com.omnichannel.domain.auth.entity.RolePermission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RolePermissionRepository extends JpaRepository<RolePermission, UUID> {
    List<RolePermission> findAllByDeletedFalse();
    List<RolePermission> findAllByRoleAndDeletedFalse(Role role);
    Optional<RolePermission> findByRoleAndFeatureKeyAndDeletedFalse(Role role, FeatureKey featureKey);
}
