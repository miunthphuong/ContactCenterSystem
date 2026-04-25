package com.omnichannel.domain.customer.controller;

import com.omnichannel.domain.customer.dto.CreateCustomerRequest;
import com.omnichannel.domain.customer.dto.CustomerDto;
import com.omnichannel.domain.customer.dto.UpdateCustomerRequest;
import com.omnichannel.domain.customer.entity.CustomerStage;
import com.omnichannel.domain.customer.entity.MemberRank;
import com.omnichannel.domain.customer.service.CustomerService;
import com.omnichannel.shared.dto.ApiResponse;
import com.omnichannel.shared.dto.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/v1/customers")
@RequiredArgsConstructor
public class CustomerController {

    private final CustomerService customerService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<CustomerDto>>> getAll(Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(customerService.getAll(pageable)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CustomerDto>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(customerService.getById(id)));
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<PageResponse<CustomerDto>>> search(
            @RequestParam String q, Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(customerService.search(q, pageable)));
    }

    @GetMapping("/phone/{phone}")
    public ResponseEntity<ApiResponse<CustomerDto>> getByPhone(@PathVariable String phone) {
        CustomerDto dto = customerService.getByPhone(phone);
        if (dto == null) {
            return ResponseEntity.ok(ApiResponse.ok("No customer found", null));
        }
        return ResponseEntity.ok(ApiResponse.ok(dto));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CustomerDto>> create(@Valid @RequestBody CreateCustomerRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Customer created", customerService.create(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CustomerDto>> update(
            @PathVariable UUID id, @RequestBody UpdateCustomerRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Customer updated", customerService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        customerService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Customer deleted", null));
    }

    @PostMapping("/{id}/tags")
    public ResponseEntity<ApiResponse<CustomerDto>> addTag(
            @PathVariable UUID id,
            @RequestParam String tagName,
            @RequestParam(required = false, defaultValue = "#6B7280") String color) {
        return ResponseEntity.ok(ApiResponse.ok("Tag added", customerService.addTag(id, tagName, color)));
    }

    @DeleteMapping("/{id}/tags/{tagId}")
    public ResponseEntity<ApiResponse<Void>> removeTag(
            @PathVariable UUID id, @PathVariable UUID tagId) {
        customerService.removeTag(tagId);
        return ResponseEntity.ok(ApiResponse.ok("Tag removed", null));
    }

    @PutMapping("/{id}/stage")
    public ResponseEntity<ApiResponse<CustomerDto>> updateStage(
            @PathVariable UUID id, @RequestParam CustomerStage stage) {
        return ResponseEntity.ok(ApiResponse.ok("Stage updated", customerService.updateStage(id, stage)));
    }

    @PutMapping("/{id}/member-rank")
    public ResponseEntity<ApiResponse<CustomerDto>> updateMemberRank(
            @PathVariable UUID id, @RequestParam MemberRank rank) {
        return ResponseEntity.ok(ApiResponse.ok("Member rank updated", customerService.updateMemberRank(id, rank)));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStats() {
        return ResponseEntity.ok(ApiResponse.ok(customerService.getStats()));
    }
}
