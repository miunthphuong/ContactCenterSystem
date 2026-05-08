package com.omnichannel.domain.auth.service;

import com.omnichannel.domain.auth.dto.FeaturePermissionDto;
import com.omnichannel.domain.auth.dto.RolePermissionDto;
import com.omnichannel.domain.auth.dto.UpdateRolePermissionsRequest;
import com.omnichannel.domain.auth.entity.FeatureKey;
import com.omnichannel.domain.auth.entity.PermissionAction;
import com.omnichannel.domain.auth.entity.Role;
import com.omnichannel.domain.auth.entity.RolePermission;
import com.omnichannel.domain.auth.repository.RolePermissionRepository;
import com.omnichannel.shared.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RolePermissionService {

    private final RolePermissionRepository rolePermissionRepository;

    @Transactional(readOnly = true)
    public List<RolePermissionDto> getAllRolePermissions() {
        Map<Role, List<RolePermission>> grouped = rolePermissionRepository.findAllByDeletedFalse().stream()
                .collect(Collectors.groupingBy(RolePermission::getRole));

        return Arrays.stream(Role.values())
                .map(role -> {
                    List<RolePermission> rows = grouped.getOrDefault(role, List.of());
                    List<FeaturePermissionDto> permissions = rows.stream()
                            .sorted(Comparator.comparing(RolePermission::getFeatureKey))
                            .map(this::toFeaturePermission)
                            .toList();
                    return new RolePermissionDto(role, permissions);
                })
                .toList();
    }

    @Transactional
    public RolePermissionDto updateRolePermissions(Role role, UpdateRolePermissionsRequest request) {
        List<RolePermission> existing = rolePermissionRepository.findAllByRoleAndDeletedFalse(role);
        Map<FeatureKey, RolePermission> existingByFeature = existing.stream()
                .collect(Collectors.toMap(RolePermission::getFeatureKey, it -> it));

        Set<FeatureKey> requestedKeys = new HashSet<>();

        for (UpdateRolePermissionsRequest.FeaturePermissionItem item : request.permissions()) {
            FeatureKey featureKey = parseFeatureKey(item.featureKey());
            requestedKeys.add(featureKey);

            RolePermission entity = existingByFeature.get(featureKey);
            if (entity == null) {
                entity = RolePermission.builder()
                        .role(role)
                        .featureKey(featureKey)
                        .build();
            }
            entity.setCanView(item.canView());
            entity.setCanCreate(item.canCreate());
            entity.setCanUpdate(item.canUpdate());
            entity.setCanDelete(item.canDelete());
            entity.setDeleted(false);
            rolePermissionRepository.save(entity);
        }

        for (RolePermission row : existing) {
            if (!requestedKeys.contains(row.getFeatureKey())) {
                row.setDeleted(true);
                rolePermissionRepository.save(row);
            }
        }

        List<FeaturePermissionDto> updated = rolePermissionRepository.findAllByRoleAndDeletedFalse(role).stream()
                .sorted(Comparator.comparing(RolePermission::getFeatureKey))
                .map(this::toFeaturePermission)
                .toList();

        return new RolePermissionDto(role, updated);
    }

    @Transactional(readOnly = true)
    public boolean can(Role role, FeatureKey featureKey, PermissionAction action) {
        Optional<RolePermission> rowOpt = rolePermissionRepository.findByRoleAndFeatureKeyAndDeletedFalse(role, featureKey);
        if (rowOpt.isEmpty()) {
            return false;
        }

        RolePermission row = rowOpt.get();
        return switch (action) {
            case VIEW -> row.isCanView();
            case CREATE -> row.isCanCreate();
            case UPDATE -> row.isCanUpdate();
            case DELETE -> row.isCanDelete();
        };
    }

    private FeaturePermissionDto toFeaturePermission(RolePermission row) {
        return new FeaturePermissionDto(
                row.getFeatureKey(),
                row.isCanView(),
                row.isCanCreate(),
                row.isCanUpdate(),
                row.isCanDelete()
        );
    }

    private FeatureKey parseFeatureKey(String value) {
        try {
            return FeatureKey.valueOf(value.toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new BusinessException("Invalid feature key: " + value);
        }
    }
}
