package com.omnichannel.domain.conversation.controller;

import com.omnichannel.domain.conversation.dto.AttachmentSettingsDto;
import com.omnichannel.domain.conversation.dto.UpdateAttachmentSettingsRequest;
import com.omnichannel.domain.conversation.service.AttachmentSettingsService;
import com.omnichannel.shared.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/conversations/attachments/settings")
@RequiredArgsConstructor
public class AttachmentSettingsController {

    private final AttachmentSettingsService attachmentSettingsService;

    @GetMapping
    public ResponseEntity<ApiResponse<AttachmentSettingsDto>> getSettings() {
        return ResponseEntity.ok(ApiResponse.ok(attachmentSettingsService.getSettings()));
    }

    @PutMapping
    @PreAuthorize("@authorizationService.can(authentication, 'SETTINGS', 'UPDATE')")
    public ResponseEntity<ApiResponse<AttachmentSettingsDto>> updateSettings(
            @RequestBody UpdateAttachmentSettingsRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Attachment settings updated",
                attachmentSettingsService.updateSettings(request)
        ));
    }
}
