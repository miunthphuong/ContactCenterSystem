package com.omnichannel.domain.customer.service;

import com.omnichannel.domain.customer.dto.CreateCustomerRequest;
import com.omnichannel.domain.customer.dto.CustomerDto;
import com.omnichannel.domain.customer.dto.UpdateCustomerRequest;
import com.omnichannel.domain.customer.entity.Customer;
import com.omnichannel.domain.customer.entity.CustomerStage;
import com.omnichannel.domain.customer.entity.CustomerTag;
import com.omnichannel.domain.customer.entity.MemberRank;
import com.omnichannel.domain.customer.repository.CustomerRepository;
import com.omnichannel.domain.customer.repository.CustomerTagRepository;
import com.omnichannel.shared.dto.PageResponse;
import com.omnichannel.shared.exception.BusinessException;
import com.omnichannel.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final CustomerTagRepository customerTagRepository;

    @Transactional(readOnly = true)
    public PageResponse<CustomerDto> getAll(Pageable pageable) {
        Page<CustomerDto> page = customerRepository.findAllByDeletedFalse(pageable)
                .map(this::mapToDto);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public CustomerDto getById(UUID id) {
        Customer customer = customerRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));
        return mapToDto(customer);
    }

    @Transactional(readOnly = true)
    public CustomerDto getByPhone(String phone) {
        return customerRepository.findByPhoneAndDeletedFalse(phone)
                .map(this::mapToDto)
                .orElse(null);
    }

    @Transactional
    public CustomerDto create(CreateCustomerRequest request) {
        if (request.phone() != null && !request.phone().isBlank()) {
            customerRepository.findByPhoneAndDeletedFalse(request.phone()).ifPresent(c -> {
                throw new BusinessException("Customer with phone " + request.phone() + " already exists");
            });
        }
        if (request.email() != null && !request.email().isBlank()) {
            customerRepository.findByEmailAndDeletedFalse(request.email()).ifPresent(c -> {
                throw new BusinessException("Customer with email " + request.email() + " already exists");
            });
        }

        Customer customer = Customer.builder()
                .fullName(request.fullName())
                .phone(request.phone())
                .email(request.email())
                .avatar(request.avatar())
                .gender(request.gender() != null ? request.gender() : com.omnichannel.domain.customer.entity.Gender.UNKNOWN)
                .birthday(request.birthday())
                .address(request.address())
                .city(request.city())
                .country(request.country() != null ? request.country() : "VN")
                .memberRank(request.memberRank() != null ? request.memberRank() : MemberRank.NONE)
                .stage(request.stage() != null ? request.stage() : CustomerStage.NEW)
                .lifetimeValue(request.lifetimeValue() != null ? request.lifetimeValue() : java.math.BigDecimal.ZERO)
                .notes(request.notes())
                .source(request.source())
                .externalId(request.externalId())
                .build();

        customer = customerRepository.save(customer);
        log.info("Customer created: {}", customer.getId());
        return mapToDto(customer);
    }

    @Transactional
    public CustomerDto update(UUID id, UpdateCustomerRequest request) {
        Customer customer = customerRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));

        if (request.fullName() != null && !request.fullName().isBlank()) {
            customer.setFullName(request.fullName());
        }
        if (request.phone() != null) customer.setPhone(request.phone());
        if (request.email() != null) customer.setEmail(request.email());
        if (request.avatar() != null) customer.setAvatar(request.avatar());
        if (request.gender() != null) customer.setGender(request.gender());
        if (request.birthday() != null) customer.setBirthday(request.birthday());
        if (request.address() != null) customer.setAddress(request.address());
        if (request.city() != null) customer.setCity(request.city());
        if (request.country() != null) customer.setCountry(request.country());
        if (request.memberRank() != null) customer.setMemberRank(request.memberRank());
        if (request.stage() != null) customer.setStage(request.stage());
        if (request.lifetimeValue() != null) customer.setLifetimeValue(request.lifetimeValue());
        if (request.notes() != null) customer.setNotes(request.notes());
        if (request.source() != null) customer.setSource(request.source());
        if (request.externalId() != null) customer.setExternalId(request.externalId());

        customer = customerRepository.save(customer);
        return mapToDto(customer);
    }

    @Transactional
    public void delete(UUID id) {
        Customer customer = customerRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));
        customer.setDeleted(true);
        customerRepository.save(customer);
        log.info("Customer soft-deleted: {}", id);
    }

    @Transactional(readOnly = true)
    public PageResponse<CustomerDto> search(String q, Pageable pageable) {
        Page<CustomerDto> page = customerRepository.searchByQuery(q, pageable)
                .map(this::mapToDto);
        return PageResponse.from(page);
    }

    @Transactional
    public CustomerDto addTag(UUID id, String tagName, String color) {
        Customer customer = customerRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));

        CustomerTag tag = CustomerTag.builder()
                .customer(customer)
                .name(tagName)
                .color(color)
                .build();
        customerTagRepository.save(tag);
        customer.getTags().add(tag);

        return mapToDto(customer);
    }

    @Transactional
    public void removeTag(UUID tagId) {
        customerTagRepository.findById(tagId).ifPresent(tag -> {
            customerTagRepository.delete(tag);
            log.info("Tag removed: {}", tagId);
        });
    }

    @Transactional
    public CustomerDto updateStage(UUID id, CustomerStage stage) {
        Customer customer = customerRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));
        customer.setStage(stage);
        return mapToDto(customerRepository.save(customer));
    }

    @Transactional
    public CustomerDto updateMemberRank(UUID id, MemberRank rank) {
        Customer customer = customerRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));
        customer.setMemberRank(rank);
        return mapToDto(customerRepository.save(customer));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("total", customerRepository.countByDeletedFalse());

        Map<String, Long> byStage = new HashMap<>();
        for (CustomerStage stage : CustomerStage.values()) {
            byStage.put(stage.name(), customerRepository.countByStageAndDeletedFalse(stage));
        }
        stats.put("byStage", byStage);

        Map<String, Long> byRank = new HashMap<>();
        for (MemberRank rank : MemberRank.values()) {
            byRank.put(rank.name(), (long) customerRepository.findByMemberRankAndDeletedFalse(rank).size());
        }
        stats.put("byRank", byRank);

        return stats;
    }

    private CustomerDto mapToDto(Customer customer) {
        List<String> tagNames = customer.getTags() != null
                ? customer.getTags().stream().map(CustomerTag::getName).collect(Collectors.toList())
                : List.of();

        return new CustomerDto(
                customer.getId(),
                customer.getPhone(),
                customer.getEmail(),
                customer.getFullName(),
                customer.getAvatar(),
                customer.getGender(),
                customer.getBirthday(),
                customer.getAddress(),
                customer.getCity(),
                customer.getCountry(),
                customer.getMemberRank(),
                customer.getStage(),
                customer.getTotalPoints(),
                customer.getLifetimeValue(),
                customer.getNotes(),
                customer.getSource(),
                customer.getExternalId(),
                tagNames,
                customer.getCreatedAt(),
                customer.getUpdatedAt()
        );
    }
}
