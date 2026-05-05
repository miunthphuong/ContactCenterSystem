package com.omnichannel.domain.conversation.dto;

public record UpdateAttachmentSettingsRequest(
        Integer maxFileSizeMb,
        Integer maxFilesPerUpload
) {
}
