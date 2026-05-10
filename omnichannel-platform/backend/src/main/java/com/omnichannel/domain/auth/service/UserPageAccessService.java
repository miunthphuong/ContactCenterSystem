package com.omnichannel.domain.auth.service;

import com.omnichannel.domain.auth.dto.UpdateUserPageAccessRequest;
import com.omnichannel.domain.auth.dto.UserPageAccessDto;
import com.omnichannel.domain.auth.entity.FeatureKey;
import com.omnichannel.domain.auth.entity.UserPageAccess;
import com.omnichannel.domain.auth.repository.UserPageAccessRepository;
import com.omnichannel.shared.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserPageAccessService {

    private final UserPageAccessRepository userPageAccessRepository;

    @Transactional(readOnly = true)
    public UserPageAccessDto getUserPageAccess(UUID userId) {
        List<UserPageAccess> rows = userPageAccessRepository.findAllByUserIdAndDeletedFalse(userId);
        boolean hasOverride = !rows.isEmpty();

        List<UserPageAccessDto.FeatureAccessItem> features = Arrays.stream(FeatureKey.values())
                .map(fk -> {
                    UserPageAccess row = rows.stream()
                            .filter(r -> r.getFeatureKey() == fk)
                            .findFirst()
                            .orElse(null);
                    boolean canView   = row != null && row.isCanView();
                    boolean canCreate = row != null && row.isCanCreate();
                    boolean canUpdate = row != null && row.isCanUpdate();
                    boolean canDelete = row != null && row.isCanDelete();
                    return new UserPageAccessDto.FeatureAccessItem(fk, canView, canCreate, canUpdate, canDelete);
                })
                .toList();

        return new UserPageAccessDto(userId, hasOverride, features);
    }

    @Transactional
    public UserPageAccessDto updateUserPageAccess(UUID userId, UpdateUserPageAccessRequest request) {
        List<UserPageAccess> existing = userPageAccessRepository.findAllByUserIdAndDeletedFalse(userId);
        Map<FeatureKey, UserPageAccess> existingByKey = existing.stream()
                .collect(Collectors.toMap(UserPageAccess::getFeatureKey, it -> it));

        Set<FeatureKey> requestedKeys = new HashSet<>();

        for (UpdateUserPageAccessRequest.FeatureAccessItem item : request.features()) {
            FeatureKey featureKey = parseFeatureKey(item.featureKey());
            requestedKeys.add(featureKey);

            UserPageAccess entity = existingByKey.get(featureKey);
            if (entity == null) {
                entity = UserPageAccess.builder()
                        .userId(userId)
                        .featureKey(featureKey)
                        .build();
            }
            entity.setCanView(item.canView());
            entity.setCanCreate(item.canCreate());
            entity.setCanUpdate(item.canUpdate());
            entity.setCanDelete(item.canDelete());
            entity.setDeleted(false);
            userPageAccessRepository.save(entity);
        }

        // Soft-delete rows no longer in the request
        for (UserPageAccess row : existing) {
            if (!requestedKeys.contains(row.getFeatureKey())) {
                row.setDeleted(true);
                userPageAccessRepository.save(row);
            }
        }

        return getUserPageAccess(userId);
    }

    @Transactional
    public void clearUserPageAccess(UUID userId) {
        List<UserPageAccess> existing = userPageAccessRepository.findAllByUserIdAndDeletedFalse(userId);
        for (UserPageAccess row : existing) {
            row.setDeleted(true);
            userPageAccessRepository.save(row);
        }
    }

    private FeatureKey parseFeatureKey(String value) {
        try {
            return FeatureKey.valueOf(value.toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new BusinessException("Invalid feature key: " + value);
        }
    }
}
