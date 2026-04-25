package com.omnichannel.domain.survey.controller;

import com.omnichannel.domain.survey.dto.CreateSurveyRequest;
import com.omnichannel.domain.survey.dto.SurveyDto;
import com.omnichannel.domain.survey.dto.SurveyStatsDto;
import com.omnichannel.domain.survey.service.SurveyService;
import com.omnichannel.shared.dto.ApiResponse;
import com.omnichannel.shared.dto.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.UUID;

@RestController
@RequestMapping("/v1/surveys")
@RequiredArgsConstructor
public class SurveyController {

    private final SurveyService surveyService;

    @PostMapping
    public ResponseEntity<ApiResponse<SurveyDto>> submit(@Valid @RequestBody CreateSurveyRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Survey submitted", surveyService.submit(request)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<SurveyDto>>> getAll(Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(surveyService.getAll(pageable)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SurveyDto>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(surveyService.getById(id)));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<SurveyStatsDto>> getStats(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) UUID agentId) {
        return ResponseEntity.ok(ApiResponse.ok(surveyService.getStats(from, to, agentId)));
    }
}
