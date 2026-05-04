package com.omnichannel.domain.loyalty.service;

import com.omnichannel.domain.customer.entity.Customer;
import com.omnichannel.domain.customer.repository.CustomerRepository;
import com.omnichannel.domain.loyalty.dto.*;
import com.omnichannel.domain.loyalty.entity.*;
import com.omnichannel.domain.loyalty.repository.*;
import com.omnichannel.shared.dto.PageResponse;
import com.omnichannel.shared.exception.BusinessException;
import com.omnichannel.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class LoyaltyService {

    private final CustomerLoyaltyRepository customerLoyaltyRepository;
    private final LoyaltyProgramRepository loyaltyProgramRepository;
    private final PointTransactionRepository pointTransactionRepository;
    private final VoucherRepository voucherRepository;
    private final CustomerRepository customerRepository;

    @Transactional(readOnly = true)
    public PageResponse<LoyaltyProgramDto> getPrograms(Pageable pageable) {
        List<LoyaltyProgram> all = loyaltyProgramRepository.findAllByDeletedFalse();
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), all.size());
        List<LoyaltyProgramDto> slice = all.subList(start < all.size() ? start : all.size(), end)
                .stream().map(this::mapProgramToDto).collect(Collectors.toList());
        Page<LoyaltyProgramDto> page = new PageImpl<>(slice, pageable, all.size());
        return PageResponse.from(page);
    }

    @Transactional
    public LoyaltyProgramDto createProgram(LoyaltyProgramDto request) {
        LoyaltyProgram program = LoyaltyProgram.builder()
                .name(request.name())
                .description(request.description())
                .status(request.status() != null ? request.status() : LoyaltyStatus.ACTIVE)
                .pointsPerAmount(request.pointsPerAmount() > 0 ? request.pointsPerAmount() : 1.0)
                .startDate(request.startDate())
                .endDate(request.endDate())
                .build();
        program = loyaltyProgramRepository.save(program);
        log.info("Loyalty program created: {}", program.getName());
        return mapProgramToDto(program);
    }

    @Transactional
    public CustomerLoyaltyDto enrollCustomer(UUID customerId, UUID programId) {
        if (customerLoyaltyRepository.existsByCustomerIdAndProgramId(customerId, programId)) {
            throw new BusinessException("Customer is already enrolled in this program");
        }

        Customer customer = customerRepository.findById(customerId)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerId));

        LoyaltyProgram program = loyaltyProgramRepository.findById(programId)
                .orElseThrow(() -> new ResourceNotFoundException("Program not found: " + programId));

        MembershipTier lowestTier = program.getTiers().stream()
                .min(Comparator.comparingInt(MembershipTier::getSortOrder))
                .orElse(null);

        CustomerLoyalty loyalty = CustomerLoyalty.builder()
                .customer(customer)
                .program(program)
                .currentTier(lowestTier)
                .currentPoints(0)
                .totalEarnedPoints(0)
                .totalRedeemedPoints(0)
                .joinedAt(LocalDateTime.now())
                .build();

        loyalty = customerLoyaltyRepository.save(loyalty);
        log.info("Customer {} enrolled in program {}", customerId, programId);
        return mapLoyaltyToDto(loyalty);
    }

    @Transactional(readOnly = true)
    public CustomerLoyaltyDto getCustomerLoyalty(UUID customerId) {
        CustomerLoyalty loyalty = customerLoyaltyRepository.findByCustomerId(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Loyalty record not found for customer: " + customerId));
        return mapLoyaltyToDto(loyalty);
    }

    @Transactional
    public PointTransactionDto earnPoints(UUID customerId, int points, String description, String refId) {
        PointTransaction tx = PointTransaction.builder()
                .customerId(customerId)
                .type(PointTransactionType.EARN)
                .points(points)
                .description(description)
                .referenceId(refId)
                .build();
        tx = pointTransactionRepository.save(tx);

        customerLoyaltyRepository.findByCustomerId(customerId).ifPresent(loyalty -> {
            loyalty.setCurrentPoints(loyalty.getCurrentPoints() + points);
            loyalty.setTotalEarnedPoints(loyalty.getTotalEarnedPoints() + points);
            customerLoyaltyRepository.save(loyalty);
        });

        updateTierIfNeeded(customerId);
        log.info("Earned {} points for customer {}", points, customerId);
        return mapTransactionToDto(tx);
    }

    @Transactional
    public PointTransactionDto redeemPoints(UUID customerId, int points, String description) {
        CustomerLoyalty loyalty = customerLoyaltyRepository.findByCustomerId(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Loyalty record not found for customer: " + customerId));

        if (loyalty.getCurrentPoints() < points) {
            throw new BusinessException("Insufficient points. Available: " + loyalty.getCurrentPoints());
        }

        PointTransaction tx = PointTransaction.builder()
                .customerId(customerId)
                .type(PointTransactionType.REDEEM)
                .points(-points)
                .description(description)
                .build();
        tx = pointTransactionRepository.save(tx);

        loyalty.setCurrentPoints(loyalty.getCurrentPoints() - points);
        loyalty.setTotalRedeemedPoints(loyalty.getTotalRedeemedPoints() + points);
        customerLoyaltyRepository.save(loyalty);

        log.info("Redeemed {} points for customer {}", points, customerId);
        return mapTransactionToDto(tx);
    }

    @Transactional(readOnly = true)
    public List<PointTransactionDto> getTransactionHistory(UUID customerId, Pageable pageable) {
        return pointTransactionRepository.findByCustomerIdOrderByCreatedAtDesc(customerId, pageable)
                .stream()
                .map(this::mapTransactionToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public void updateTierIfNeeded(UUID customerId) {
        customerLoyaltyRepository.findByCustomerId(customerId).ifPresent(loyalty -> {
            int currentPoints = loyalty.getTotalEarnedPoints();
            List<MembershipTier> tiers = loyalty.getProgram().getTiers();

            tiers.stream()
                    .filter(t -> currentPoints >= t.getMinPoints() && currentPoints <= t.getMaxPoints())
                    .findFirst()
                    .ifPresent(newTier -> {
                        if (loyalty.getCurrentTier() == null ||
                                !loyalty.getCurrentTier().getId().equals(newTier.getId())) {
                            loyalty.setCurrentTier(newTier);
                            customerLoyaltyRepository.save(loyalty);
                            log.info("Customer {} upgraded to tier {}", customerId, newTier.getName());
                        }
                    });
        });
    }

    @Transactional(readOnly = true)
    public List<VoucherDto> getAllVouchers() {
        return voucherRepository.findAll().stream()
                .map(this::mapVoucherToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public VoucherDto createVoucher(VoucherDto request) {
        if (voucherRepository.findByCode(request.code()).isPresent()) {
            throw new BusinessException("Voucher code already exists: " + request.code());
        }

        Voucher voucher = Voucher.builder()
                .code(request.code())
                .type(request.type())
                .discountValue(request.discountValue())
                .minOrderAmount(request.minOrderAmount())
                .maxDiscount(request.maxDiscount())
                .usageLimit(request.usageLimit())
                .expiresAt(request.expiresAt())
                .active(true)
                .customerId(request.customerId())
                .build();

        return mapVoucherToDto(voucherRepository.save(voucher));
    }

    @Transactional(readOnly = true)
    public Optional<VoucherDto> validateVoucher(String code, UUID customerId, BigDecimal orderAmount) {
        return voucherRepository.findByCodeAndActiveTrue(code)
                .filter(v -> v.getExpiresAt() == null || v.getExpiresAt().isAfter(LocalDateTime.now()))
                .filter(v -> v.getUsedCount() < v.getUsageLimit())
                .filter(v -> v.getCustomerId() == null || v.getCustomerId().equals(customerId))
                .filter(v -> v.getMinOrderAmount() == null || orderAmount.compareTo(v.getMinOrderAmount()) >= 0)
                .map(this::mapVoucherToDto);
    }

    @Transactional
    public VoucherDto useVoucher(String code, UUID customerId) {
        Voucher voucher = voucherRepository.findByCodeAndActiveTrue(code)
                .orElseThrow(() -> new ResourceNotFoundException("Voucher not found or inactive: " + code));

        if (voucher.getUsedCount() >= voucher.getUsageLimit()) {
            throw new BusinessException("Voucher usage limit reached");
        }
        if (voucher.getExpiresAt() != null && voucher.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BusinessException("Voucher has expired");
        }
        if (voucher.getCustomerId() != null && !voucher.getCustomerId().equals(customerId)) {
            throw new BusinessException("Voucher is not valid for this customer");
        }

        voucher.setUsedCount(voucher.getUsedCount() + 1);
        if (voucher.getUsedCount() >= voucher.getUsageLimit()) {
            voucher.setActive(false);
        }

        return mapVoucherToDto(voucherRepository.save(voucher));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getLoyaltyStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalEnrolled", customerLoyaltyRepository.count());
        stats.put("totalVouchers", voucherRepository.count());
        stats.put("activeVouchers", voucherRepository.findByCustomerIdAndActiveTrue(null).size());
        stats.put("totalTransactions", pointTransactionRepository.count());
        return stats;
    }

    private LoyaltyProgramDto mapProgramToDto(LoyaltyProgram p) {
        return new LoyaltyProgramDto(
                p.getId(), p.getName(), p.getDescription(), p.getStatus(),
                p.getPointsPerAmount(), p.getStartDate(), p.getEndDate(), p.getCreatedAt()
        );
    }

    private CustomerLoyaltyDto mapLoyaltyToDto(CustomerLoyalty l) {
        return new CustomerLoyaltyDto(
                l.getId(),
                l.getCustomer() != null ? l.getCustomer().getId() : null,
                l.getCustomer() != null ? l.getCustomer().getFullName() : null,
                l.getProgram() != null ? l.getProgram().getId() : null,
                l.getProgram() != null ? l.getProgram().getName() : null,
                l.getCurrentTier() != null ? l.getCurrentTier().getId() : null,
                l.getCurrentTier() != null ? l.getCurrentTier().getName() : null,
                l.getCurrentTier() != null ? l.getCurrentTier().getBadgeColor() : null,
                l.getCurrentPoints(),
                l.getTotalEarnedPoints(),
                l.getTotalRedeemedPoints(),
                l.getJoinedAt(),
                l.getCreatedAt()
        );
    }

    private PointTransactionDto mapTransactionToDto(PointTransaction t) {
        return new PointTransactionDto(
                t.getId(), t.getCustomerId(), t.getType(), t.getPoints(),
                t.getDescription(), t.getReferenceId(), t.getReferenceType(),
                t.getExpiresAt(), t.getCreatedAt()
        );
    }

    private VoucherDto mapVoucherToDto(Voucher v) {
        return new VoucherDto(
                v.getId(), v.getCode(), v.getType(), v.getDiscountValue(),
                v.getMinOrderAmount(), v.getMaxDiscount(), v.getUsageLimit(),
                v.getUsedCount(), v.getExpiresAt(), v.isActive(),
                v.getCustomerId(), v.getCreatedAt()
        );
    }
}
