package com.omnichannel.domain.auth.service;

import com.omnichannel.domain.auth.entity.FeatureKey;
import com.omnichannel.domain.auth.entity.PermissionAction;
import com.omnichannel.domain.auth.entity.Role;
import com.omnichannel.domain.auth.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component("authorizationService")
@RequiredArgsConstructor
public class AuthorizationService {

    private final RolePermissionService rolePermissionService;

    public boolean can(Authentication authentication, String featureKey, String action) {
        if (authentication == null || authentication.getPrincipal() == null) {
            return false;
        }

        if (!(authentication.getPrincipal() instanceof User user)) {
            return false;
        }

        // SYSTEM_ADMIN has implicit full access to everything
        if (user.getRole() == Role.SYSTEM_ADMIN) {
            return true;
        }

        try {
            FeatureKey feature = FeatureKey.valueOf(featureKey.toUpperCase(Locale.ROOT));
            PermissionAction permissionAction = PermissionAction.valueOf(action.toUpperCase(Locale.ROOT));
            return rolePermissionService.can(user.getRole(), feature, permissionAction);
        } catch (Exception ex) {
            return false;
        }
    }

    public boolean canManageRole(Authentication authentication, String roleName) {
        if (authentication == null || authentication.getPrincipal() == null) {
            return false;
        }
        if (!(authentication.getPrincipal() instanceof User user)) {
            return false;
        }
        if (!can(authentication, "ROLE_MANAGEMENT", "UPDATE")) {
            return false;
        }
        return user.getRole() == Role.SYSTEM_ADMIN || !"SYSTEM_ADMIN".equalsIgnoreCase(roleName);
    }
}
