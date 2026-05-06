package com.omnichannel.domain.campaign.service;

import com.omnichannel.domain.campaign.dto.*;
import com.omnichannel.domain.campaign.entity.Campaign;
import com.omnichannel.domain.campaign.entity.CampaignStatus;
import com.omnichannel.domain.campaign.entity.Segment;
import com.omnichannel.domain.campaign.repository.CampaignRepository;
import com.omnichannel.domain.campaign.repository.SegmentRepository;
import com.omnichannel.shared.dto.PageResponse;
import com.omnichannel.shared.exception.BusinessException;
import com.omnichannel.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class CampaignService {

    private final CampaignRepository campaignRepository;
    private final SegmentRepository segmentRepository;

    @Transactional(readOnly = true)
    public PageResponse<CampaignDto> getAll(Pageable pageable) {
        Page<CampaignDto> page = campaignRepository.findAllByDeletedFalse(pageable).map(this::mapToDto);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public CampaignDto getById(UUID id) {
        Campaign campaign = campaignRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + id));
        return mapToDto(campaign);
    }

    @Transactional
    public CampaignDto create(CreateCampaignRequest request, String userEmail) {
        CampaignStatus initialStatus = CampaignStatus.DRAFT;
        if (request.scheduledAt() != null) {
            if (request.scheduledAt().isBefore(LocalDateTime.now())) {
                throw new BusinessException("Scheduled time must be in the future");
            }
            initialStatus = CampaignStatus.SCHEDULED;
        }

        Campaign campaign = Campaign.builder()
                .name(request.name())
                .type(request.type())
                .status(initialStatus)
                .subject(request.subject())
                .content(request.content())
                .description(request.description())
                .segmentId(request.segmentId())
                .scheduledAt(request.scheduledAt())
                .createdByEmail(userEmail)
                .build();
        campaign = campaignRepository.save(campaign);
        log.info("Campaign created: {} by {}", campaign.getName(), userEmail);
        return mapToDto(campaign);
    }

    @Transactional
    public CampaignDto update(UUID id, CreateCampaignRequest request) {
        Campaign campaign = campaignRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + id));

        if (campaign.getStatus() != CampaignStatus.DRAFT && campaign.getStatus() != CampaignStatus.SCHEDULED) {
            throw new BusinessException("Only DRAFT or SCHEDULED campaigns can be updated");
        }

        if (request.name() != null) campaign.setName(request.name());
        if (request.subject() != null) campaign.setSubject(request.subject());
        if (request.content() != null) campaign.setContent(request.content());
        if (request.description() != null) campaign.setDescription(request.description());
        if (request.segmentId() != null) campaign.setSegmentId(request.segmentId());
        if (request.scheduledAt() != null) campaign.setScheduledAt(request.scheduledAt());

        return mapToDto(campaignRepository.save(campaign));
    }

    @Transactional
    public CampaignDto schedule(UUID id, LocalDateTime scheduledAt) {
        Campaign campaign = campaignRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + id));

        if (campaign.getStatus() != CampaignStatus.DRAFT) {
            throw new BusinessException("Only DRAFT campaigns can be scheduled");
        }
        if (scheduledAt.isBefore(LocalDateTime.now())) {
            throw new BusinessException("Scheduled time must be in the future");
        }

        campaign.setScheduledAt(scheduledAt);
        campaign.setStatus(CampaignStatus.SCHEDULED);
        return mapToDto(campaignRepository.save(campaign));
    }

    @Transactional
    public CampaignDto launch(UUID id) {
        Campaign campaign = campaignRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + id));

        if (campaign.getStatus() != CampaignStatus.DRAFT && campaign.getStatus() != CampaignStatus.SCHEDULED
                && campaign.getStatus() != CampaignStatus.PAUSED) {
            throw new BusinessException("Campaign cannot be launched in its current status: " + campaign.getStatus());
        }

        campaign.setStatus(CampaignStatus.RUNNING);
        campaign.setStartedAt(LocalDateTime.now());
        return mapToDto(campaignRepository.save(campaign));
    }

    @Transactional
    public CampaignDto pause(UUID id) {
        Campaign campaign = campaignRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + id));

        if (campaign.getStatus() != CampaignStatus.RUNNING) {
            throw new BusinessException("Only RUNNING campaigns can be paused");
        }

        campaign.setStatus(CampaignStatus.PAUSED);
        return mapToDto(campaignRepository.save(campaign));
    }

    @Transactional
    public CampaignDto cancel(UUID id) {
        Campaign campaign = campaignRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + id));

        if (campaign.getStatus() == CampaignStatus.COMPLETED || campaign.getStatus() == CampaignStatus.CANCELLED) {
            throw new BusinessException("Campaign is already " + campaign.getStatus());
        }

        campaign.setStatus(CampaignStatus.CANCELLED);
        return mapToDto(campaignRepository.save(campaign));
    }

    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void processCampaigns() {
        List<Campaign> scheduled = campaignRepository.findByStatusAndScheduledAtBeforeAndDeletedFalse(
                CampaignStatus.SCHEDULED, LocalDateTime.now());

        for (Campaign campaign : scheduled) {
            try {
                campaign.setStatus(CampaignStatus.RUNNING);
                campaign.setStartedAt(LocalDateTime.now());
                campaignRepository.save(campaign);
                processCampaign(campaign.getId());
            } catch (Exception e) {
                log.error("Error processing campaign {}: {}", campaign.getId(), e.getMessage(), e);
            }
        }
    }

    @Transactional
    public void processCampaign(UUID id) {
        Campaign campaign = campaignRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + id));

        // In a real implementation, this would send messages to all segment customers.
        // Here we simulate completion.
        log.info("Processing campaign: {} ({})", campaign.getName(), campaign.getId());
        campaign.setStatus(CampaignStatus.COMPLETED);
        campaign.setCompletedAt(LocalDateTime.now());
        campaignRepository.save(campaign);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getCampaignStats(UUID id) {
        Campaign campaign = campaignRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + id));

        Map<String, Object> stats = new HashMap<>();
        stats.put("id", campaign.getId());
        stats.put("name", campaign.getName());
        stats.put("status", campaign.getStatus());
        stats.put("totalRecipients", campaign.getTotalRecipients());
        stats.put("sentCount", campaign.getSentCount());
        stats.put("deliveredCount", campaign.getDeliveredCount());
        stats.put("readCount", campaign.getReadCount());
        stats.put("clickCount", campaign.getClickCount());
        stats.put("failedCount", campaign.getFailedCount());

        if (campaign.getTotalRecipients() > 0) {
            stats.put("deliveryRate", (double) campaign.getDeliveredCount() / campaign.getTotalRecipients() * 100);
            stats.put("openRate", (double) campaign.getReadCount() / campaign.getTotalRecipients() * 100);
            stats.put("clickRate", (double) campaign.getClickCount() / campaign.getTotalRecipients() * 100);
        }
        return stats;
    }

    @Transactional(readOnly = true)
    public PageResponse<SegmentDto> getSegments(Pageable pageable) {
        Page<SegmentDto> page = segmentRepository.findAllByDeletedFalse(pageable).map(this::mapSegmentToDto);
        return PageResponse.from(page);
    }

    @Transactional
    public SegmentDto createSegment(CreateSegmentRequest request) {
        Segment segment = Segment.builder()
                .name(request.name())
                .description(request.description())
                .criteria(request.criteria())
                .dynamic(request.dynamic())
                .build();
        return mapSegmentToDto(segmentRepository.save(segment));
    }

    private CampaignDto mapToDto(Campaign c) {
        return new CampaignDto(
                c.getId(), c.getName(), c.getType(), c.getStatus(),
            c.getSubject(), c.getContent(), c.getDescription(), c.getSegmentId(),
                c.getScheduledAt(), c.getStartedAt(), c.getCompletedAt(),
                c.getTotalRecipients(), c.getSentCount(), c.getDeliveredCount(),
                c.getReadCount(), c.getClickCount(), c.getFailedCount(),
                c.getCreatedByEmail(), c.getCreatedAt(), c.getUpdatedAt()
        );
    }

    private SegmentDto mapSegmentToDto(Segment s) {
        return new SegmentDto(
                s.getId(), s.getName(), s.getDescription(), s.getCriteria(),
                s.getCustomerCount(), s.isDynamic(), s.getCreatedByEmail(),
                s.getCreatedAt(), s.getUpdatedAt()
        );
    }
}
