package com.omnichannel.domain.system.repository;

import com.omnichannel.domain.system.entity.SystemIssue;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface SystemIssueRepository extends JpaRepository<SystemIssue, UUID> {
    
    List<SystemIssue> findByStatusOrderByOccurredAtDesc(String status);
    
    Page<SystemIssue> findByStatusOrderByOccurredAtDesc(String status, Pageable pageable);
    
    Page<SystemIssue> findByComponentOrderByOccurredAtDesc(String component, Pageable pageable);
    
    List<SystemIssue> findByComponentAndStatusOrderByOccurredAtDesc(String component, String status);
    
    Page<SystemIssue> findByOccurredAtAfterOrderByOccurredAtDesc(LocalDateTime dateTime, Pageable pageable);
    
    long countByStatus(String status);
    
    long countByComponent(String component);
}
