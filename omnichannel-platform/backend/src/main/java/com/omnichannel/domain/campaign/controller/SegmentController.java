package com.omnichannel.domain.campaign.controller;

import com.omnichannel.domain.campaign.dto.CreateSegmentRequest;
import com.omnichannel.domain.campaign.dto.SegmentDto;
import com.omnichannel.domain.campaign.service.CampaignService;
import com.omnichannel.shared.dto.ApiResponse;
import com.omnichannel.shared.dto.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/segments")
@RequiredArgsConstructor
public class SegmentController {

    private final CampaignService campaignService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<SegmentDto>>> getAll(Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(campaignService.getSegments(pageable)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<SegmentDto>> create(@Valid @RequestBody CreateSegmentRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Segment created", campaignService.createSegment(request)));
    }
}
