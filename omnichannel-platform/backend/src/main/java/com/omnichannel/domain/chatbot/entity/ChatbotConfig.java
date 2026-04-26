package com.omnichannel.domain.chatbot.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "chatbot_config")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatbotConfig {

    @Id
    private Long id;

    @Column(nullable = false)
    @Builder.Default
    private boolean enabled = false;

    @Column(columnDefinition = "text")
    @Builder.Default
    private String systemPrompt = "Bạn là nhân viên hỗ trợ khách hàng thân thiện và chuyên nghiệp. " +
            "Hãy trả lời câu hỏi của khách hàng một cách ngắn gọn, rõ ràng và hữu ích. " +
            "Nếu câu hỏi vượt quá khả năng của bạn hoặc khách hàng yêu cầu gặp nhân viên, " +
            "hãy thông báo rằng bạn sẽ chuyển cuộc trò chuyện đến nhân viên hỗ trợ.";

    /** "ANTHROPIC" or "AZURE" */
    @Column(length = 20)
    @Builder.Default
    private String provider = "ANTHROPIC";

    // ── Anthropic / Claude ──────────────────────────────────────────────────

    @Column(length = 100)
    @Builder.Default
    private String model = "claude-sonnet-4-6";

    @Column
    @Builder.Default
    private Integer maxTokens = 1024;

    @Column(length = 200)
    private String botName;

    /** Anthropic API key — stored in DB; overrides env var when set. */
    @Column(length = 500)
    private String apiKey;

    // ── Azure OpenAI ────────────────────────────────────────────────────────

    @Column(length = 500)
    @Builder.Default
    private String azureEndpoint = "https://ifd-copilot-openai-test.openai.azure.com/";

    @Column(length = 200)
    @Builder.Default
    private String azureDeployment = "IFD-Copilot-TEST";

    @Column(length = 50)
    @Builder.Default
    private String azureApiVersion = "2024-12-01-preview";

    @Column(length = 100)
    @Builder.Default
    private String azureModel = "gpt-4o-mini";

    /** Azure subscription key — stored in DB; overrides env var when set. */
    @Column(length = 500)
    private String azureApiKey;

    @PrePersist
    @PreUpdate
    void defaults() {
        if (id == null) id = 1L;
        if (botName == null || botName.isBlank()) botName = "AI Assistant";
        if (provider == null || provider.isBlank()) provider = "ANTHROPIC";
    }
}
