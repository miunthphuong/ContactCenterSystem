package com.omnichannel.domain.loyalty.controller;

import com.omnichannel.domain.loyalty.dto.*;
import com.omnichannel.domain.loyalty.service.LoyaltyService;
import com.omnichannel.shared.dto.ApiResponse;
import com.omnichannel.shared.dto.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/v1/loyalty")
@RequiredArgsConstructor
public class LoyaltyController {

    private final LoyaltyService loyaltyService;

    // ── Programs ─────────────────────────────────────────────────────────────

    @GetMapping("/programs")
    public ResponseEntity<ApiResponse<PageResponse<LoyaltyProgramDto>>> getPrograms(Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(loyaltyService.getPrograms(pageable)));
    }

    @PostMapping("/programs")
    public ResponseEntity<ApiResponse<LoyaltyProgramDto>> createProgram(
            @RequestBody LoyaltyProgramDto request) {
        return ResponseEntity.ok(ApiResponse.ok("Program created", loyaltyService.createProgram(request)));
    }

    // ── Enroll ────────────────────────────────────────────────────────────────

    @PostMapping("/enroll")
    public ResponseEntity<ApiResponse<CustomerLoyaltyDto>> enroll(
            @RequestBody EnrollRequest body) {
        return ResponseEntity.ok(ApiResponse.ok("Customer enrolled",
                loyaltyService.enrollCustomer(body.customerId(), body.programId())));
    }

    // ── Customer loyalty (singular + plural aliases) ──────────────────────────

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<ApiResponse<CustomerLoyaltyDto>> getCustomerLoyalty(
            @PathVariable UUID customerId) {
        return ResponseEntity.ok(ApiResponse.ok(loyaltyService.getCustomerLoyalty(customerId)));
    }

    @GetMapping("/customers/{customerId}")
    public ResponseEntity<ApiResponse<CustomerLoyaltyDto>> getCustomerLoyaltyPlural(
            @PathVariable UUID customerId) {
        return ResponseEntity.ok(ApiResponse.ok(loyaltyService.getCustomerLoyalty(customerId)));
    }

    // ── Points ────────────────────────────────────────────────────────────────

    @PostMapping("/earn")
    public ResponseEntity<ApiResponse<PointTransactionDto>> earnPoints(
            @Valid @RequestBody EarnPointsRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Points earned",
                loyaltyService.earnPoints(request.customerId(), request.points(),
                        request.description(), request.referenceId())));
    }

    @PostMapping("/redeem")
    public ResponseEntity<ApiResponse<PointTransactionDto>> redeemPoints(
            @Valid @RequestBody RedeemPointsRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Points redeemed",
                loyaltyService.redeemPoints(request.customerId(), request.points(), request.description())));
    }

    // ── History (singular + plural + alias) ──────────────────────────────────

    @GetMapping("/customer/{customerId}/history")
    public ResponseEntity<ApiResponse<List<PointTransactionDto>>> getHistory(
            @PathVariable UUID customerId, Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(loyaltyService.getTransactionHistory(customerId, pageable)));
    }

    @GetMapping("/customers/{customerId}/transactions")
    public ResponseEntity<ApiResponse<List<PointTransactionDto>>> getTransactions(
            @PathVariable UUID customerId, Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(loyaltyService.getTransactionHistory(customerId, pageable)));
    }

    @GetMapping("/customer/{customerId}/transactions")
    public ResponseEntity<ApiResponse<List<PointTransactionDto>>> getTransactionsSingular(
            @PathVariable UUID customerId, Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(loyaltyService.getTransactionHistory(customerId, pageable)));
    }

    // ── Stats ─────────────────────────────────────────────────────────────────

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStats() {
        return ResponseEntity.ok(ApiResponse.ok(loyaltyService.getLoyaltyStats()));
    }
}
