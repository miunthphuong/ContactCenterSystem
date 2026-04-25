package com.omnichannel.domain.campaign.repository;

import com.omnichannel.domain.campaign.entity.Segment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface SegmentRepository extends JpaRepository<Segment, UUID> {

    Page<Segment> findAllByDeletedFalse(Pageable pageable);

    boolean existsByNameAndDeletedFalse(String name);
}
