package com.omnichannel.domain.system.repository;

import com.omnichannel.domain.system.entity.DataBackupRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface DataBackupRecordRepository extends JpaRepository<DataBackupRecord, UUID> {
    List<DataBackupRecord> findAllByOrderByCreatedAtDesc();
}
