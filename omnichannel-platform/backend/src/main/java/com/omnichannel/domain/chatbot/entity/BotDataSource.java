package com.omnichannel.domain.chatbot.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "bot_data_sources")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class BotDataSource {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private BotDataSourceType type;

    @Column(name = "source_url", columnDefinition = "text")
    private String sourceUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private BotDataSourceStatus status = BotDataSourceStatus.PENDING;

    @Column(name = "chunk_count", nullable = false)
    @Builder.Default
    private int chunkCount = 0;

    @Column(name = "error_msg", columnDefinition = "text")
    private String errorMsg;

    @Column(name = "original_content", columnDefinition = "text")
    private String originalContent;

    @Column(name = "uploaded_by", length = 255)
    private String uploadedBy;

    @Column(name = "uploaded_at")
    private LocalDateTime uploadedAt;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    // ── API_JSON specific config ─────────────────────────────────────────────
    @Column(name = "api_url", columnDefinition = "text")
    private String apiUrl;

    @Column(name = "api_method", length = 10)
    private String apiMethod;

    /** JSON object string of custom headers, e.g. {"Authorization":"Bearer xxx"} */
    @Column(name = "api_headers", columnDefinition = "text")
    private String apiHeaders;

    /** Optional request body for POST requests (JSON string). */
    @Column(name = "api_body", columnDefinition = "text")
    private String apiBody;

    /** Dot-notation path to extract target array/object from response, e.g. "data.items" */
    @Column(name = "api_json_path", length = 500)
    private String apiJsonPath;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
