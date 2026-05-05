package com.omnichannel.domain.conversation.service;

import com.omnichannel.domain.conversation.dto.AttachmentSettingsDto;
import com.omnichannel.domain.conversation.dto.UpdateAttachmentSettingsRequest;
import com.omnichannel.domain.conversation.entity.AttachmentSettings;
import com.omnichannel.domain.conversation.repository.AttachmentSettingsRepository;
import com.omnichannel.shared.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AttachmentSettingsService {

    private static final long SETTINGS_ID = 1L;

    private final AttachmentSettingsRepository attachmentSettingsRepository;

    public AttachmentSettingsDto getSettings() {
        return toDto(loadSettings());
    }

    @Transactional
    public AttachmentSettingsDto updateSettings(UpdateAttachmentSettingsRequest request) {
        AttachmentSettings settings = loadSettings();

        if (request.maxFileSizeMb() != null) {
            if (request.maxFileSizeMb() < 1 || request.maxFileSizeMb() > 500) {
                throw new BusinessException("Max file size must be between 1 MB and 500 MB");
            }
            settings.setMaxFileSizeMb(request.maxFileSizeMb());
        }

        if (request.maxFilesPerUpload() != null) {
            if (request.maxFilesPerUpload() < 1 || request.maxFilesPerUpload() > 20) {
                throw new BusinessException("Max files per upload must be between 1 and 20");
            }
            settings.setMaxFilesPerUpload(request.maxFilesPerUpload());
        }

        attachmentSettingsRepository.save(settings);
        return toDto(settings);
    }

    AttachmentSettings loadSettingsEntity() {
        return loadSettings();
    }

    private AttachmentSettings loadSettings() {
        return attachmentSettingsRepository.findById(SETTINGS_ID).orElseGet(() ->
                attachmentSettingsRepository.save(AttachmentSettings.builder().id(SETTINGS_ID).build())
        );
    }

    private AttachmentSettingsDto toDto(AttachmentSettings settings) {
        return new AttachmentSettingsDto(settings.getMaxFileSizeMb(), settings.getMaxFilesPerUpload());
    }
}
