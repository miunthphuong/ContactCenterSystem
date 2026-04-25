package com.omnichannel.domain.loyalty.controller;

import com.omnichannel.domain.loyalty.dto.VoucherDto;
import com.omnichannel.domain.loyalty.service.LoyaltyService;
import com.omnichannel.shared.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/v1/vouchers")
@RequiredArgsConstructor
public class VoucherController {

    private final LoyaltyService loyaltyService;

    @PostMapping
    public ResponseEntity<ApiResponse<VoucherDto>> create(@RequestBody VoucherDto request) {
        return ResponseEntity.ok(ApiResponse.ok("Voucher created", loyaltyService.createVoucher(request)));
    }

    @GetMapping("/validate")
    public ResponseEntity<ApiResponse<VoucherDto>> validate(
            @RequestParam String code,
            @RequestParam UUID customerId,
            @RequestParam(defaultValue = "0") BigDecimal orderAmount) {
        Optional<VoucherDto> voucher = loyaltyService.validateVoucher(code, customerId, orderAmount);
        return voucher
                .map(v -> ResponseEntity.ok(ApiResponse.ok("Voucher is valid", v)))
                .orElse(ResponseEntity.ok(ApiResponse.<VoucherDto>error("Voucher is invalid or not applicable")));
    }

    @PostMapping("/use")
    public ResponseEntity<ApiResponse<VoucherDto>> use(
            @RequestParam String code,
            @RequestParam UUID customerId) {
        return ResponseEntity.ok(ApiResponse.ok("Voucher used", loyaltyService.useVoucher(code, customerId)));
    }
}
