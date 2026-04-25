package com.omnichannel.domain.survey.repository;

import com.omnichannel.domain.survey.entity.Survey;
import com.omnichannel.domain.survey.entity.SurveyType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface SurveyRepository extends JpaRepository<Survey, UUID> {

    Page<Survey> findAllByDeletedFalse(Pageable pageable);

    List<Survey> findByAgentIdAndCreatedAtBetween(UUID agentId, LocalDateTime from, LocalDateTime to);

    List<Survey> findByCreatedAtBetween(LocalDateTime from, LocalDateTime to);

    List<Survey> findByType(SurveyType type);

    @Query("SELECT AVG(s.rating) FROM Survey s WHERE s.deleted = false " +
            "AND (:agentId IS NULL OR s.agentId = :agentId) " +
            "AND s.createdAt BETWEEN :from AND :to")
    Double getAverageRating(@Param("agentId") UUID agentId,
                            @Param("from") LocalDateTime from,
                            @Param("to") LocalDateTime to);
}
