package com.omnichannel.domain.conversation.dto;

public record AttachmentUploadResponse(
        String objectKey,
        String fileUrl,
        String fileName,
        long fileSize,
        String contentType
) {
}
