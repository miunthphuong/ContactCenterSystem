package com.omnichannel.domain.loyalty.controller;

import com.omnichannel.domain.loyalty.dto.CustomerLoyaltyDto;
import com.omnichannel.domain.loyalty.dto.EarnPointsRequest;
import com.omnichannel.domain.loyalty.dto.PointTransactionDto;
import com.omnichannel.domain.loyalty.dto.RedeemPointsRequest;
import com.omnichannel.domain.loyalty.service.LoyaltyService;
import com.omnichannel.shared.dto.ApiResponse;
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

    @PostMapping("/enroll")
    public ResponseEntity<ApiResponse<CustomerLoyaltyDto>> enroll(
            @RequestParam UUID customerId,
            @RequestParam UUID programId) {
        return ResponseEntity.ok(ApiResponse.ok("Customer enrolled",
                loyaltyService.enrollCustomer(customerId, programId)));
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<ApiResponse<CustomerLoyaltyDto>> getCustomerLoyalty(@PathVariable UUID customerId) {
        return ResponseEntity.ok(ApiResponse.ok(loyaltyService.getCustomerLoyalty(customerId)));
    }

    @PostMapping("/earn")
    public ResponseEntity<ApiResponse<PointTransactionDto>> earnPoints(@Valid @RequestBody EarnPointsRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Points earned",
                loyaltyService.earnPoints(request.customerId(), request.points(),
                        request.description(), request.referenceId())));
    }

    @PostMapping("/redeem")
    public ResponseEntity<ApiResponse<PointTransactionDto>> redeemPoints(@Valid @RequestBody RedeemPointsRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Points redeemed",
                loyaltyService.redeemPoints(request.customerId(), request.points(), request.description())));
    }

    @GetMapping("/customer/{customerId}/history")
    public ResponseEntity<ApiResponse<List<PointTransactionDto>>> getHistory(
            @PathVariable UUID customerId, Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(loyaltyService.getTransactionHistory(customerId, pageable)));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStats() {
        return ResponseEntity.ok(ApiResponse.ok(loyaltyService.getLoyaltyStats()));
    }
}
