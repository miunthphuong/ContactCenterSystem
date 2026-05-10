package com.omnichannel.domain.system.controller;

import com.omnichannel.domain.system.dto.*;
import com.omnichannel.domain.system.service.DataManagementService;
import com.omnichannel.shared.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/v1/admin/data")
@RequiredArgsConstructor
@PreAuthorize("@authorizationService.can(authentication, 'DATA_MANAGEMENT', 'VIEW')")
public class DataManagementController {

    private final DataManagementService dataManagementService;

    /** Preview current data counts per domain */
    @GetMapping("/preview")
    public ResponseEntity<ApiResponse<DataPreviewDto>> preview() {
        return ResponseEntity.ok(ApiResponse.ok(dataManagementService.getPreview()));
    }

    /** Reset selected domains — creates a backup record before deleting */
    @PostMapping("/reset")
    @PreAuthorize("@authorizationService.can(authentication, 'DATA_MANAGEMENT', 'DELETE')")
    public ResponseEntity<ApiResponse<DataBackupDto>> reset(@RequestBody DataResetRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(dataManagementService.resetDomains(request)));
    }

    /** List all backup records (newest first) */
    @GetMapping("/backups")
    public ResponseEntity<ApiResponse<List<DataBackupDto>>> listBackups() {
        return ResponseEntity.ok(ApiResponse.ok(dataManagementService.getBackups()));
    }

    /**
     * Revert a backup — re-seeds the domains that were deleted.
     * Can be called multiple times on the same backup.
     * Query param `businessDomain` specifies which data profile to use on re-seed.
     */
    @PostMapping("/backups/{id}/revert")
    @PreAuthorize("@authorizationService.can(authentication, 'DATA_MANAGEMENT', 'UPDATE')")
    public ResponseEntity<ApiResponse<DataBackupDto>> revert(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "ecommerce") String businessDomain) {
        return ResponseEntity.ok(ApiResponse.ok(dataManagementService.revertBackup(id, businessDomain)));
    }

    /** Delete a backup record to free up storage */
    @DeleteMapping("/backups/{id}")
    @PreAuthorize("@authorizationService.can(authentication, 'DATA_MANAGEMENT', 'DELETE')")
    public ResponseEntity<ApiResponse<Void>> deleteBackup(@PathVariable UUID id) {
        dataManagementService.deleteBackup(id);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    /** Update flag and/or comment on a backup record */
    @PatchMapping("/backups/{id}")
    @PreAuthorize("@authorizationService.can(authentication, 'DATA_MANAGEMENT', 'UPDATE')")
    public ResponseEntity<ApiResponse<DataBackupDto>> updateBackup(
            @PathVariable UUID id,
            @RequestBody DataBackupUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(dataManagementService.updateBackup(id, request)));
    }

    /** Seed test data for selected domains and business profile */
    @PostMapping("/seed")
    @PreAuthorize("@authorizationService.can(authentication, 'DATA_MANAGEMENT', 'CREATE')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> seed(@RequestBody DataSeedRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(dataManagementService.seedData(request)));
    }
}
