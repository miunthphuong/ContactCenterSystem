package com.omnichannel.domain.conversation.repository;

import com.omnichannel.domain.conversation.entity.AttachmentSettings;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttachmentSettingsRepository extends JpaRepository<AttachmentSettings, Long> {
}
