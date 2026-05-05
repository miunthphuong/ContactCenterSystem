package com.omnichannel.domain.conversation.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "attachment_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AttachmentSettings {

    @Id
    private Long id;

    @Column(nullable = false)
    @Builder.Default
    private Integer maxFileSizeMb = 100;

    @Column(nullable = false)
    @Builder.Default
    private Integer maxFilesPerUpload = 10;

    @PrePersist
    @PreUpdate
    void defaults() {
        if (id == null) id = 1L;
        if (maxFileSizeMb == null || maxFileSizeMb < 1) maxFileSizeMb = 100;
        if (maxFilesPerUpload == null || maxFilesPerUpload < 1) maxFilesPerUpload = 10;
    }
}
