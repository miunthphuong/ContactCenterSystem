package com.omnichannel.domain.chatbot.service;

import com.omnichannel.domain.chatbot.dto.ChatbotConfigDto;
import com.omnichannel.domain.chatbot.dto.UpdateChatbotConfigRequest;
import com.omnichannel.domain.chatbot.entity.ChatbotConfig;
import com.omnichannel.domain.chatbot.repository.ChatbotConfigRepository;
import com.omnichannel.domain.conversation.dto.MessageDto;
import com.omnichannel.domain.conversation.entity.*;
import com.omnichannel.domain.conversation.repository.ConversationRepository;
import com.omnichannel.domain.conversation.repository.MessageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatbotService {

    private final ChatbotConfigRepository configRepository;
    private final MessageRepository messageRepository;
    private final ConversationRepository conversationRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final RestTemplate restTemplate;

    @Value("${chatbot.api-key:}")
    private String anthropicApiKeyEnv;

    @Value("${azure.openai.api-key:}")
    private String azureApiKeyEnv;

    private static final String CLAUDE_API_URL = "https://api.anthropic.com/v1/messages";
    private static final long CONFIG_ID = 1L;

    // ── Config management ────────────────────────────────────────────────────

    public ChatbotConfigDto getConfig() {
        return toDto(loadConfig());
    }

    @Transactional
    public ChatbotConfigDto updateConfig(UpdateChatbotConfigRequest req) {
        ChatbotConfig cfg = loadConfig();

        if (req.enabled() != null)     cfg.setEnabled(req.enabled());
        if (req.systemPrompt() != null) cfg.setSystemPrompt(req.systemPrompt());
        if (req.model() != null)        cfg.setModel(req.model());
        if (req.maxTokens() != null)    cfg.setMaxTokens(req.maxTokens());
        if (req.botName() != null && !req.botName().isBlank()) cfg.setBotName(req.botName());
        if (req.provider() != null && !req.provider().isBlank()) cfg.setProvider(req.provider());

        // null = keep existing; blank = clear; value = update
        if (req.apiKey() != null)
            cfg.setApiKey(req.apiKey().isBlank() ? null : req.apiKey());
        if (req.azureApiKey() != null)
            cfg.setAzureApiKey(req.azureApiKey().isBlank() ? null : req.azureApiKey());

        if (req.azureEndpoint() != null)   cfg.setAzureEndpoint(req.azureEndpoint());
        if (req.azureDeployment() != null) cfg.setAzureDeployment(req.azureDeployment());
        if (req.azureApiVersion() != null) cfg.setAzureApiVersion(req.azureApiVersion());
        if (req.azureModel() != null)      cfg.setAzureModel(req.azureModel());

        configRepository.save(cfg);
        return toDto(cfg);
    }

    private ChatbotConfig loadConfig() {
        return configRepository.findById(CONFIG_ID).orElseGet(() -> {
            ChatbotConfig def = ChatbotConfig.builder().id(CONFIG_ID).build();
            return configRepository.save(def);
        });
    }

    private ChatbotConfigDto toDto(ChatbotConfig cfg) {
        // Anthropic key
        String effAnthropicKey = resolveApiKey(cfg);
        boolean anthropicOk = effAnthropicKey != null && !effAnthropicKey.isBlank();

        // Azure key
        String effAzureKey = resolveAzureApiKey(cfg);
        boolean azureOk = effAzureKey != null && !effAzureKey.isBlank();

        return new ChatbotConfigDto(
                cfg.isEnabled(), cfg.getSystemPrompt(),
                cfg.getModel(), cfg.getMaxTokens(), cfg.getBotName(),
                anthropicOk, anthropicOk ? maskKey(effAnthropicKey) : null,
                cfg.getProvider() != null ? cfg.getProvider() : "ANTHROPIC",
                cfg.getAzureEndpoint(), cfg.getAzureDeployment(),
                cfg.getAzureApiVersion(), cfg.getAzureModel(),
                azureOk, azureOk ? maskKey(effAzureKey) : null
        );
    }

    /** Returns "sk-ant-••••••rX4A" style masked key. */
    private String maskKey(String key) {
        if (key == null || key.length() < 8) return "••••••••";
        String suffix = key.substring(key.length() - 4);
        return key.substring(0, Math.min(10, key.length() - 4))
                .replaceAll(".", "•") + suffix;
    }

    /** Effective Anthropic API key: DB value takes priority over env var. */
    private String resolveApiKey(ChatbotConfig cfg) {
        String dbKey = cfg.getApiKey();
        return (dbKey != null && !dbKey.isBlank()) ? dbKey : anthropicApiKeyEnv;
    }

    /** Effective Azure API key: DB value takes priority over env var. */
    private String resolveAzureApiKey(ChatbotConfig cfg) {
        String dbKey = cfg.getAzureApiKey();
        return (dbKey != null && !dbKey.isBlank()) ? dbKey : azureApiKeyEnv;
    }

    // ── Auto-reply logic ─────────────────────────────────────────────────────

    @Transactional
    public String processAutoReply(Conversation conversation, String customerMessage) {
        ChatbotConfig cfg = loadConfig();
        if (!cfg.isEnabled()) return null;

        if (conversation.getAssignedAgent() != null) return null;
        ConversationStatus status = conversation.getStatus();
        if (status == ConversationStatus.CLOSED || status == ConversationStatus.RESOLVED) return null;

        try {
            List<Message> recent = messageRepository
                    .findTop10ByConversationIdOrderByCreatedAtDesc(conversation.getId());
            Collections.reverse(recent);

            List<Map<String, String>> apiMessages = buildApiMessages(recent, customerMessage);
            if (apiMessages.isEmpty()) return null;

            String provider = cfg.getProvider() != null ? cfg.getProvider() : "ANTHROPIC";
            String aiText;

            if ("AZURE".equalsIgnoreCase(provider)) {
                String azureKey = resolveAzureApiKey(cfg);
                if (azureKey == null || azureKey.isBlank()) {
                    log.debug("Azure API key not configured, skipping auto-reply");
                    return null;
                }
                aiText = callAzureOpenAiApi(cfg, apiMessages, azureKey);
            } else {
                String anthropicKey = resolveApiKey(cfg);
                if (anthropicKey == null || anthropicKey.isBlank()) {
                    log.debug("Anthropic API key not configured, skipping auto-reply");
                    return null;
                }
                aiText = callClaudeApi(cfg, apiMessages, anthropicKey);
            }

            if (aiText == null || aiText.isBlank()) return null;

            Message botMessage = Message.builder()
                    .conversation(conversation)
                    .senderType(SenderType.BOT)
                    .senderName(cfg.getBotName() != null ? cfg.getBotName() : "AI Assistant")
                    .messageType(MessageType.TEXT)
                    .content(aiText)
                    .build();
            botMessage = messageRepository.save(botMessage);

            conversation.setLastMessageContent(aiText);
            conversation.setLastMessageAt(LocalDateTime.now());
            conversationRepository.save(conversation);

            MessageDto dto = new MessageDto(
                    botMessage.getId(), conversation.getId(),
                    SenderType.BOT, null, botMessage.getSenderName(), null,
                    MessageType.TEXT, aiText,
                    null, null, null, false, false, null,
                    botMessage.getCreatedAt()
            );
            messagingTemplate.convertAndSend("/topic/conversations/" + conversation.getId(), dto);

            log.info("Chatbot ({}) auto-replied in conversation={}", provider, conversation.getId());
            return aiText;

        } catch (Exception e) {
            log.error("Chatbot error for conversation={}: {}", conversation.getId(), e.getMessage());
            return null;
        }
    }

    // ── Message helpers ──────────────────────────────────────────────────────

    /**
     * Converts message history + new customer message into alternating user/assistant pairs.
     * Both Claude and Azure OpenAI share this format (minus the system message).
     */
    private List<Map<String, String>> buildApiMessages(List<Message> history, String latestUserMessage) {
        List<Map<String, String>> raw = new ArrayList<>();
        for (Message m : history) {
            if (m.getContent() == null || m.getContent().isBlank()) continue;
            String role = m.getSenderType() == SenderType.CUSTOMER ? "user" : "assistant";
            raw.add(Map.of("role", role, "content", m.getContent()));
        }
        raw.add(Map.of("role", "user", "content", latestUserMessage));

        // Merge consecutive same-role messages
        List<Map<String, String>> merged = new ArrayList<>();
        for (Map<String, String> msg : raw) {
            if (!merged.isEmpty() && merged.get(merged.size() - 1).get("role").equals(msg.get("role"))) {
                String combined = merged.get(merged.size() - 1).get("content") + "\n" + msg.get("content");
                merged.set(merged.size() - 1, Map.of("role", msg.get("role"), "content", combined));
            } else {
                merged.add(msg);
            }
        }

        // Must start with "user"
        while (!merged.isEmpty() && !"user".equals(merged.get(0).get("role"))) {
            merged.remove(0);
        }
        return merged;
    }

    // ── Anthropic Claude ─────────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    private String callClaudeApi(ChatbotConfig cfg, List<Map<String, String>> messages, String apiKey) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-api-key", apiKey);
        headers.set("anthropic-version", "2023-06-01");

        Map<String, Object> body = new HashMap<>();
        body.put("model", cfg.getModel() != null ? cfg.getModel() : "claude-sonnet-4-6");
        body.put("max_tokens", cfg.getMaxTokens() != null ? cfg.getMaxTokens() : 1024);
        body.put("system", cfg.getSystemPrompt());
        body.put("messages", messages);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
        Map<String, Object> response = restTemplate.postForObject(CLAUDE_API_URL, entity, Map.class);

        if (response == null) return null;
        List<Map<String, Object>> content = (List<Map<String, Object>>) response.get("content");
        if (content == null || content.isEmpty()) return null;
        return (String) content.get(0).get("text");
    }

    // ── Azure OpenAI ─────────────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    private String callAzureOpenAiApi(ChatbotConfig cfg, List<Map<String, String>> messages, String apiKey) {
        String endpoint  = cfg.getAzureEndpoint()   != null ? cfg.getAzureEndpoint()   : "";
        String deploy    = cfg.getAzureDeployment()  != null ? cfg.getAzureDeployment()  : "";
        String apiVersion = cfg.getAzureApiVersion() != null ? cfg.getAzureApiVersion() : "2024-12-01-preview";

        // Normalize endpoint — ensure no trailing slash before appending path
        String base = endpoint.endsWith("/") ? endpoint.substring(0, endpoint.length() - 1) : endpoint;
        String url = base + "/openai/deployments/" + deploy
                + "/chat/completions?api-version=" + apiVersion;

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("api-key", apiKey);

        // Build message list with system message prepended
        List<Map<String, String>> azureMessages = new ArrayList<>();
        if (cfg.getSystemPrompt() != null && !cfg.getSystemPrompt().isBlank()) {
            azureMessages.add(Map.of("role", "system", "content", cfg.getSystemPrompt()));
        }
        azureMessages.addAll(messages);

        Map<String, Object> body = new HashMap<>();
        body.put("messages", azureMessages);
        body.put("max_tokens", cfg.getMaxTokens() != null ? cfg.getMaxTokens() : 1024);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
        Map<String, Object> response = restTemplate.postForObject(url, entity, Map.class);

        if (response == null) return null;
        List<Map<String, Object>> choices = (List<Map<String, Object>>) response.get("choices");
        if (choices == null || choices.isEmpty()) return null;
        Map<String, Object> message = (Map<String, Object>) choices.get(0).get("message");
        if (message == null) return null;
        return (String) message.get("content");
    }
}
