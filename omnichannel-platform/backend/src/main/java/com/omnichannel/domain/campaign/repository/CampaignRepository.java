package com.omnichannel.domain.campaign.repository;

import com.omnichannel.domain.campaign.entity.Campaign;
import com.omnichannel.domain.campaign.entity.CampaignStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface CampaignRepository extends JpaRepository<Campaign, UUID> {

    Page<Campaign> findAllByDeletedFalse(Pageable pageable);

    List<Campaign> findByStatusAndDeletedFalse(CampaignStatus status);

    List<Campaign> findByStatusAndScheduledAtBeforeAndDeletedFalse(CampaignStatus status, LocalDateTime time);

    long countByStatus(CampaignStatus status);
}
