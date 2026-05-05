package com.omnichannel.domain.conversation.dto;

public record AttachmentSettingsDto(
        int maxFileSizeMb,
        int maxFilesPerUpload
) {
}
