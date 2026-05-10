package com.omnichannel.domain.chatbot.service;

import com.omnichannel.domain.chatbot.dto.ChatbotConfigDto;
import com.omnichannel.domain.chatbot.dto.AskChatbotResponse;
import com.omnichannel.domain.chatbot.dto.UpdateChatbotConfigRequest;
import com.omnichannel.domain.chatbot.entity.BotDataChunk;
import com.omnichannel.domain.chatbot.entity.ChatbotConfig;
import com.omnichannel.domain.chatbot.repository.BotDataChunkRepository;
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
    private final BotDataChunkRepository chunkRepository;
    private final MessageRepository messageRepository;
    private final ConversationRepository conversationRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final RestTemplate restTemplate;

    private static final int RAG_MAX_CHUNKS = 8;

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

    public AskChatbotResponse askWithKnowledge(String question) {
        ChatbotConfig cfg = loadConfig();
        String provider = cfg.getProvider() != null ? cfg.getProvider() : "ANTHROPIC";
        String effectiveSystemPrompt = buildRagSystemPrompt(cfg.getSystemPrompt(), question);
        String answer;

        List<Map<String, String>> messages = List.of(Map.of("role", "user", "content", question));

        if ("AZURE".equalsIgnoreCase(provider)) {
            String azureKey = resolveAzureApiKey(cfg);
            if (azureKey == null || azureKey.isBlank()) {
                log.debug("Azure API key not configured, using fallback knowledge");
                answer = buildFallbackAnswerFromKnowledge(question);
            } else {
                answer = callAzureOpenAiApi(cfg, effectiveSystemPrompt, messages, azureKey);
            }
        } else {
            String anthropicKey = resolveApiKey(cfg);
            if (anthropicKey == null || anthropicKey.isBlank()) {
                log.debug("Anthropic API key not configured, using fallback knowledge");
                answer = buildFallbackAnswerFromKnowledge(question);
            } else {
                answer = callClaudeApi(cfg, effectiveSystemPrompt, messages, anthropicKey);
            }
        }

        if (answer == null || answer.isBlank()) {
            answer = "Hiện tại tôi chưa thể tạo câu trả lời phù hợp. Vui lòng thử lại hoặc liên hệ với bộ phận hỗ trợ.";
        }

        List<BotDataChunk> refsChunks = getRelevantChunks(question);
        List<String> refs = refsChunks.stream()
                .map(c -> {
                    String title = c.getSourceTitle() != null ? c.getSourceTitle() : "Nguồn nội bộ";
                    if (c.getSourceUrl() != null && !c.getSourceUrl().isBlank()) {
                        return title + " - " + c.getSourceUrl();
                    }
                    return title;
                })
                .distinct()
                .toList();
        
        log.info("Chatbot ({}) answered question with {} references", provider, refs.size());
        return new AskChatbotResponse(answer, refs);
    }

    @Transactional
    public String processAutoReply(Conversation conversation, String customerMessage) {
        ChatbotConfig cfg = loadConfig();
        if (!cfg.isEnabled()) {
            log.debug("Chatbot disabled, skipping auto-reply");
            return null;
        }
        ConversationStatus status = conversation.getStatus();
        if (status == ConversationStatus.CLOSED || status == ConversationStatus.RESOLVED) {
            log.debug("Conversation status is {}, skipping auto-reply", status);
            return null;
        }

        try {
            List<Message> recent = messageRepository
                    .findTop10ByConversationIdOrderByCreatedAtDesc(conversation.getId());
            Collections.reverse(recent);

            List<Map<String, String>> apiMessages = buildApiMessages(recent, customerMessage);
            if (apiMessages.isEmpty()) {
                log.debug("No messages to process for conversation {}", conversation.getId());
                return null;
            }

            // ── RAG: inject business knowledge context ──────────────────────
            String effectiveSystemPrompt = buildRagSystemPrompt(cfg.getSystemPrompt(), customerMessage);

            String provider = cfg.getProvider() != null ? cfg.getProvider() : "ANTHROPIC";
            String aiText;

            if ("AZURE".equalsIgnoreCase(provider)) {
                String azureKey = resolveAzureApiKey(cfg);
                if (azureKey == null || azureKey.isBlank()) {
                    log.debug("Azure API key not configured, skipping auto-reply");
                    return null;
                }
                aiText = callAzureOpenAiApi(cfg, effectiveSystemPrompt, apiMessages, azureKey);
            } else {
                String anthropicKey = resolveApiKey(cfg);
                if (anthropicKey == null || anthropicKey.isBlank()) {
                    log.debug("Anthropic API key not configured, skipping auto-reply");
                    return null;
                }
                aiText = callClaudeApi(cfg, effectiveSystemPrompt, apiMessages, anthropicKey);
            }

            if (aiText == null || aiText.isBlank()) {
                log.debug("AI returned empty response");
                return null;
            }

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
            log.error("Chatbot error for conversation={}: {}", conversation.getId(), e.getMessage(), e);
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

    // ── RAG context builder ───────────────────────────────────────────────────

    private String buildRagSystemPrompt(String basePrompt, String userQuery) {
        try {
            List<BotDataChunk> chunks = getRelevantChunks(userQuery);

            // Strong constraint: AI MUST prioritize chatbot data sources, never use general knowledge
            String ragConstraint = "\n\nQUY TẮC BẮT BUỘC:\n" +
                    "1. LUÔN ưu tiên sử dụng THÔNG TIN DOANH NGHIỆP được cung cấp ở trên để trả lời khách hàng.\n" +
                    "2. Nếu câu hỏi không có trong dữ liệu trên, hãy thông báo lịch sự rằng bạn chưa có thông tin đó " +
                    "và đề nghị khách liên hệ nhân viên hỗ trợ để được giúp đỡ thêm.\n" +
                    "3. TUYỆT ĐỐI KHÔNG tự bịa, suy đoán, hoặc sử dụng kiến thức chung ngoài dữ liệu được cung cấp.\n" +
                    "4. Trả lời bằng ngôn ngữ phù hợp với câu hỏi của khách hàng.";

            if (chunks.isEmpty()) {
                log.debug("RAG: No chunks found, restricting AI to knowledge base only");
                String noDataNotice = "--- THÔNG TIN DOANH NGHIỆP ---\n" +
                        "(Hiện không có dữ liệu nào phù hợp với câu hỏi này trong kho dữ liệu chatbot.)\n" +
                        "--- HẾT THÔNG TIN DOANH NGHIỆP ---\n";
                return ragConstraint + "\n\n" + noDataNotice + (basePrompt != null ? "\n" + basePrompt : "");
            }

            StringBuilder ctx = new StringBuilder();
            ctx.append("--- THÔNG TIN DOANH NGHIỆP (nguồn dữ liệu ưu tiên để trả lời khách hàng) ---\n");
            for (BotDataChunk chunk : chunks) {
                if (chunk.getSourceTitle() != null && !chunk.getSourceTitle().isBlank()) {
                    ctx.append("[Nguồn: ").append(chunk.getSourceTitle());
                    if (chunk.getSourceUrl() != null && !chunk.getSourceUrl().isBlank()) {
                        ctx.append(" - ").append(chunk.getSourceUrl());
                    }
                    ctx.append("]\n");
                }
                ctx.append(chunk.getContent()).append("\n\n");
            }
            ctx.append("--- HẾT THÔNG TIN DOANH NGHIỆP ---\n");

            String fullPrompt = ragConstraint + "\n\n" + ctx + (basePrompt != null ? "\n" + basePrompt : "");
            log.debug("RAG: Injected {} chunks into system prompt (priority mode)", chunks.size());
            return fullPrompt;
        } catch (Exception e) {
            log.warn("RAG context retrieval failed: {}", e.getMessage());
            return basePrompt;
        }
    }

    private List<BotDataChunk> getRelevantChunks(String query) {
        if (query == null || query.isBlank()) return List.of();
        
        log.debug("RAG: Searching for relevant chunks with query: '{}'", query);
        
        // 1. Try full-text search
        List<BotDataChunk> chunks = chunkRepository.searchRelevantChunks(query, RAG_MAX_CHUNKS);
        if (!chunks.isEmpty()) {
            log.debug("RAG: Found {} chunks via full-text search", chunks.size());
            return chunks;
        }
        
        // 2. Try unaccent-based search (handles Vietnamese diacritics)
        chunks = chunkRepository.searchByUnaccent(query.trim(), RAG_MAX_CHUNKS);
        if (!chunks.isEmpty()) {
            log.debug("RAG: Found {} chunks via unaccent search", chunks.size());
            return chunks;
        }
        
        // 3. Try multi-keyword search — iterate over adjacent keyword pairs
        String[] keywords = query.trim().split("\\s+");
        if (keywords.length >= 2) {
            int pairs = Math.min(keywords.length - 1, 3); // try up to 3 pairs
            for (int i = 0; i < pairs && chunks.isEmpty(); i++) {
                chunks = chunkRepository.searchByMultipleKeywords(
                    keywords[i].trim(),
                    keywords[i + 1].trim(),
                    RAG_MAX_CHUNKS
                );
            }
            if (!chunks.isEmpty()) {
                log.debug("RAG: Found {} chunks via multi-keyword search", chunks.size());
                return chunks;
            }
        }

        // 4. Fallback: search each keyword individually and collect unique results
        Set<UUID> seen = new LinkedHashSet<>();
        List<BotDataChunk> combined = new ArrayList<>();
        for (int i = 0; i < Math.min(keywords.length, 3) && combined.size() < RAG_MAX_CHUNKS; i++) {
            String kw = keywords[i].trim();
            if (kw.length() < 2) continue;
            chunkRepository.searchByKeyword(kw, RAG_MAX_CHUNKS).forEach(c -> {
                if (seen.add(c.getId())) combined.add(c);
            });
        }
        if (!combined.isEmpty()) {
            log.debug("RAG: Found {} chunks via per-keyword fallback search", combined.size());
            return combined.subList(0, Math.min(combined.size(), RAG_MAX_CHUNKS));
        }

        // 5. Last resort: search by first keyword only
        String firstKeyword = keywords[0].trim();
        chunks = chunkRepository.searchByKeyword(firstKeyword, RAG_MAX_CHUNKS);
        if (!chunks.isEmpty()) {
            log.debug("RAG: Found {} chunks via keyword search for '{}'", chunks.size(), firstKeyword);
            return chunks;
        }
        
        log.debug("RAG: No relevant chunks found for query: '{}'", query);
        return List.of();
    }

    private String buildFallbackAnswerFromKnowledge(String question) {
        List<BotDataChunk> chunks = getRelevantChunks(question);
        if (chunks.isEmpty()) {
            return "Hiện tại tôi chưa tìm thấy thông tin phù hợp trong dữ liệu doanh nghiệp. Bạn vui lòng cung cấp thêm chi tiết.";
        }
        StringBuilder sb = new StringBuilder("Dựa trên dữ liệu doanh nghiệp hiện có:\n");
        for (int i = 0; i < Math.min(3, chunks.size()); i++) {
            sb.append("- ").append(chunks.get(i).getContent()).append("\n");
        }
        return sb.toString().trim();
    }

    // ── Anthropic Claude ─────────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    private String callClaudeApi(ChatbotConfig cfg, String systemPrompt, List<Map<String, String>> messages, String apiKey) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-api-key", apiKey);
        headers.set("anthropic-version", "2023-06-01");

        Map<String, Object> body = new HashMap<>();
        body.put("model", cfg.getModel() != null ? cfg.getModel() : "claude-sonnet-4-6");
        body.put("max_tokens", cfg.getMaxTokens() != null ? cfg.getMaxTokens() : 1024);
        body.put("system", systemPrompt);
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
    private String callAzureOpenAiApi(ChatbotConfig cfg, String systemPrompt, List<Map<String, String>> messages, String apiKey) {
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
        if (systemPrompt != null && !systemPrompt.isBlank()) {
            azureMessages.add(Map.of("role", "system", "content", systemPrompt));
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
