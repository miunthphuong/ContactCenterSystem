package com.omnichannel.domain.system.entity;

import com.omnichannel.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(name = "data_backup_records")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DataBackupRecord extends BaseEntity {

    @Column(length = 200)
    private String createdByEmail;

    @Column(columnDefinition = "text")
    private String description;

    @Column(length = 20, nullable = false)
    @Builder.Default
    private String status = "ACTIVE"; // ACTIVE | REVERTED

    /** Short flag label: STABLE | DEMO | TESTING | EXPERIMENTAL | null */
    @Column(length = 50)
    private String flag;

    /** Free-text annotation added/edited after backup creation */
    @Column(columnDefinition = "text")
    private String comment;

    private LocalDateTime deletedAt;
    private LocalDateTime revertedAt;

    @Column(nullable = false)
    @Builder.Default
    private int revertCount = 0;

    /** JSON array: [{"domain":"customers","label":"Customers","count":15}, ...] */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "domains_data", columnDefinition = "jsonb", nullable = false)
    @Builder.Default
    private String domainsData = "[]";
}
