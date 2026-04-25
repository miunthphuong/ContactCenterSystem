package com.omnichannel.domain.campaign.controller;

import com.omnichannel.domain.campaign.dto.CampaignDto;
import com.omnichannel.domain.campaign.dto.CreateCampaignRequest;
import com.omnichannel.domain.campaign.service.CampaignService;
import com.omnichannel.shared.dto.ApiResponse;
import com.omnichannel.shared.dto.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/v1/campaigns")
@RequiredArgsConstructor
public class CampaignController {

    private final CampaignService campaignService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<CampaignDto>>> getAll(Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(campaignService.getAll(pageable)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CampaignDto>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(campaignService.getById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CampaignDto>> create(
            @Valid @RequestBody CreateCampaignRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.ok("Campaign created",
                campaignService.create(request, userDetails.getUsername())));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CampaignDto>> update(
            @PathVariable UUID id, @RequestBody CreateCampaignRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Campaign updated", campaignService.update(id, request)));
    }

    @PutMapping("/{id}/schedule")
    public ResponseEntity<ApiResponse<CampaignDto>> schedule(
            @PathVariable UUID id,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime scheduledAt) {
        return ResponseEntity.ok(ApiResponse.ok("Campaign scheduled", campaignService.schedule(id, scheduledAt)));
    }

    @PutMapping("/{id}/launch")
    public ResponseEntity<ApiResponse<CampaignDto>> launch(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok("Campaign launched", campaignService.launch(id)));
    }

    @PutMapping("/{id}/pause")
    public ResponseEntity<ApiResponse<CampaignDto>> pause(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok("Campaign paused", campaignService.pause(id)));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<CampaignDto>> cancel(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok("Campaign cancelled", campaignService.cancel(id)));
    }

    @GetMapping("/{id}/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStats(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(campaignService.getCampaignStats(id)));
    }
}
