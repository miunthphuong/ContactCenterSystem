package com.omnichannel.domain.system.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.omnichannel.domain.auth.entity.Role;
import com.omnichannel.domain.auth.entity.User;
import com.omnichannel.domain.auth.entity.UserStatus;
import com.omnichannel.domain.auth.repository.UserRepository;
import com.omnichannel.domain.campaign.entity.*;
import com.omnichannel.domain.campaign.repository.CampaignRepository;
import com.omnichannel.domain.conversation.entity.*;
import com.omnichannel.domain.conversation.repository.*;
import com.omnichannel.domain.customer.entity.*;
import com.omnichannel.domain.customer.repository.CustomerRepository;
import com.omnichannel.domain.knowledge.entity.*;
import com.omnichannel.domain.knowledge.repository.*;
import com.omnichannel.domain.loyalty.entity.*;
import com.omnichannel.domain.loyalty.repository.*;
import com.omnichannel.domain.survey.entity.Survey;
import com.omnichannel.domain.survey.entity.SurveyType;
import com.omnichannel.domain.survey.repository.SurveyRepository;
import com.omnichannel.domain.system.dto.*;
import com.omnichannel.domain.system.entity.DataBackupRecord;
import com.omnichannel.domain.system.repository.DataBackupRecordRepository;
import com.omnichannel.domain.ticket.entity.*;
import com.omnichannel.domain.ticket.repository.*;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class DataManagementService {

    private final UserRepository userRepository;
    private final CustomerRepository customerRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final TicketRepository ticketRepository;
    private final TicketCommentRepository ticketCommentRepository;
    private final CampaignRepository campaignRepository;
    private final KnowledgeArticleRepository knowledgeArticleRepository;
    private final KnowledgeCategoryRepository knowledgeCategoryRepository;
    private final SurveyRepository surveyRepository;
    private final LoyaltyProgramRepository loyaltyProgramRepository;
    private final CustomerLoyaltyRepository customerLoyaltyRepository;
    private final VoucherRepository voucherRepository;
    private final ChannelRepository channelRepository;
    private final ConversationAssignmentHistoryRepository assignmentHistoryRepository;
    private final DataBackupRecordRepository backupRepository;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;

    @PersistenceContext
    private EntityManager entityManager;

    // ─── Preview ────────────────────────────────────────────────────────────

    public DataPreviewDto getPreview() {
        List<DataPreviewDto.DomainCountDto> domains = List.of(
            domain("users",          "Users (non-admin)",   countNonAdminUsers(),
                   List.of(),           "All staff accounts except admin@omnichannel.com", false),
            domain("customers",      "Customers",           customerRepository.count(),
                   List.of("conversations", "messages", "tickets", "loyalty", "vouchers"),
                   "All customer profiles and related contact data", true),
            domain("conversations",  "Conversations",       conversationRepository.count(),
                   List.of("messages"),
                   "All conversation threads (messages will also be deleted)", true),
            domain("messages",       "Messages",            messageRepository.count(),
                   List.of(),           "All individual messages within conversations", false),
            domain("tickets",        "Tickets",             ticketRepository.count(),
                   List.of(),           "All support tickets and their comments", false),
            domain("campaigns",      "Campaigns",           campaignRepository.count(),
                   List.of(),           "All marketing campaign records", false),
            domain("knowledge",      "Knowledge Base",      knowledgeArticleRepository.count() + knowledgeCategoryRepository.count(),
                   List.of(),           "Articles and categories in the knowledge base", false),
            domain("loyalty",        "Loyalty & Vouchers",  loyaltyProgramRepository.count() + customerLoyaltyRepository.count() + voucherRepository.count(),
                   List.of(),           "Loyalty programs, enrollments, and vouchers", false),
            domain("surveys",        "Surveys",             surveyRepository.count(),
                   List.of(),           "Customer satisfaction surveys", false),
            domain("channels",       "Channels (config)",   channelRepository.count(),
                   List.of(),           "Channel configurations (Facebook, WhatsApp, etc.)", true)
        );
        long total = domains.stream().mapToLong(DataPreviewDto.DomainCountDto::getCount).sum();
        return DataPreviewDto.builder().domains(domains).totalRecords(total).build();
    }

    private long countNonAdminUsers() {
        return userRepository.findAll().stream()
                .filter(u -> !u.isDeleted() && !"admin@omnichannel.com".equalsIgnoreCase(u.getEmail()))
                .count();
    }

    private DataPreviewDto.DomainCountDto domain(String key, String label, long count,
                                                  List<String> deps, String description, boolean dangerous) {
        return DataPreviewDto.DomainCountDto.builder()
                .key(key).label(label).count(count)
                .dependsOn(deps).description(description).dangerous(dangerous)
                .build();
    }

    // ─── Reset ──────────────────────────────────────────────────────────────

    @Transactional
    public DataBackupDto resetDomains(DataResetRequest request) {
        String actor = currentUserEmail();
        List<String> domains = request.domains() == null ? List.of() : request.domains();

        // Snapshot counts before deletion
        List<DataBackupDto.DomainSnapshot> snapshots = new ArrayList<>();
        for (String d : domains) {
            snapshots.add(DataBackupDto.DomainSnapshot.builder()
                    .domain(d).label(domainLabel(d)).count(countDomain(d)).build());
        }

        LocalDateTime deletedAt = LocalDateTime.now();

        // Delete in dependency-safe order
        deleteDomains(domains);

        // Persist backup record
        String domainsJson = toJson(snapshots);
        DataBackupRecord record = backupRepository.save(DataBackupRecord.builder()
                .createdByEmail(actor)
                .description(request.description())
                .status("ACTIVE")
                .deletedAt(deletedAt)
                .domainsData(domainsJson)
                .build());

        return toDto(record, snapshots);
    }

    private void deleteDomains(List<String> domains) {
        // Determine which top-level domains need clearing
        boolean delConversations = domains.contains("conversations") || domains.contains("customers");
        boolean delTickets        = domains.contains("tickets")        || domains.contains("customers");
        boolean delKnowledge      = domains.contains("knowledge");
        boolean delLoyalty        = domains.contains("loyalty")        || domains.contains("customers");
        boolean delMessages       = domains.contains("messages")       || delConversations;
        boolean delCustomers      = domains.contains("customers");
        boolean delVouchers       = domains.contains("vouchers")       || delLoyalty;

        // ── Level 1: leaf FK-child tables (no children of their own) ──────
        if (delConversations || delTickets) {
            nativeDelete("DELETE FROM ticket_conversations");
        }
        if (delConversations) {
            nativeDelete("DELETE FROM conversation_assignment_history");
        }
        if (delMessages) {
            messageRepository.deleteAll();
        }
        if (delTickets) {
            ticketCommentRepository.deleteAll();
        }
        if (delKnowledge) {
            nativeDelete("DELETE FROM knowledge_article_tags");
            knowledgeArticleRepository.deleteAll();
            knowledgeCategoryRepository.deleteAll();
        }
        if (delLoyalty) {
            // customer_loyalty has FK to both membership_tiers (current_tier_id)
            // and loyalty_programs — must delete it first
            customerLoyaltyRepository.deleteAll();
            nativeDelete("DELETE FROM membership_tiers");
            loyaltyProgramRepository.deleteAll();
        }
        if (delVouchers) {
            voucherRepository.deleteAll();
        }

        // ── Level 2: parent tables (after children cleared) ──────────────
        if (delConversations) {
            conversationRepository.deleteAll();
        }
        if (delTickets) {
            ticketRepository.deleteAll();
        }

        // ── Level 3: customers (after all children cleared) ───────────────
        if (delCustomers) {
            nativeDelete("DELETE FROM customer_tags");
            customerRepository.deleteAll();
        }

        // ── Standalone domains ────────────────────────────────────────────
        if (domains.contains("campaigns")) campaignRepository.deleteAll();
        if (domains.contains("surveys"))   surveyRepository.deleteAll();
        if (domains.contains("channels"))  channelRepository.deleteAll();

        if (domains.contains("users")) {
            // Clear all FK references to non-admin users before hard-deleting them
            String nonAdmin = "SELECT id FROM users WHERE lower(email) != 'admin@omnichannel.com' AND deleted = false";
            // ── DELETE child rows that have NOT NULL FK to users ──────────
            nativeExec("DELETE FROM agent_manager_assignments WHERE agent_id IN (" + nonAdmin + ") OR manager_id IN (" + nonAdmin + ")");
            nativeExec("DELETE FROM marketer_manager_assignments WHERE marketer_id IN (" + nonAdmin + ") OR manager_id IN (" + nonAdmin + ")");
            nativeExec("DELETE FROM user_history_entries WHERE user_id IN (" + nonAdmin + ")");
            nativeExec("DELETE FROM user_page_access WHERE user_id IN (" + nonAdmin + ")");
            nativeExec("DELETE FROM conversation_assignment_history WHERE agent_id IN (" + nonAdmin + ")");
            nativeExec("DELETE FROM ticket_comments WHERE author_id IN (" + nonAdmin + ")");
            // ── NULL out nullable FK columns ──────────────────────────────
            nativeExec("UPDATE conversations SET assigned_agent_id = NULL WHERE assigned_agent_id IN (" + nonAdmin + ")");
            nativeExec("UPDATE tickets SET assigned_agent_id = NULL WHERE assigned_agent_id IN (" + nonAdmin + ")");
            nativeExec("UPDATE knowledge_articles SET author_id = NULL WHERE author_id IN (" + nonAdmin + ")");
            nativeExec("UPDATE routing_settings SET last_assigned_agent_id = NULL WHERE last_assigned_agent_id IN (" + nonAdmin + ")");
            nativeExec("UPDATE conversation_assignment_history SET assigned_by_id = NULL WHERE assigned_by_id IN (" + nonAdmin + ")");
            // ── Hard-delete non-admin users ───────────────────────────────
            nativeExec("DELETE FROM users WHERE lower(email) != 'admin@omnichannel.com'");
        }
    }

    /** Execute a native SQL DELETE and flush to ensure ordering. */
    private void nativeDelete(String sql) {
        entityManager.createNativeQuery(sql).executeUpdate();
        entityManager.flush();
    }

    /** Execute any native DML (DELETE or UPDATE) and flush. */
    private void nativeExec(String sql) {
        entityManager.createNativeQuery(sql).executeUpdate();
        entityManager.flush();
    }

    private String formatDuration(long ms) {
        if (ms < 1000) return ms + "ms";
        long s = ms / 1000;
        long m = s / 60;
        s = s % 60;
        if (m == 0) return s + "s " + (ms % 1000) + "ms";
        return m + "m " + s + "s";
    }

    private long countDomain(String domain) {
        return switch (domain) {
            case "users"         -> countNonAdminUsers();
            case "customers"     -> customerRepository.count();
            case "conversations" -> conversationRepository.count();
            case "messages"      -> messageRepository.count();
            case "tickets"       -> ticketRepository.count();
            case "campaigns"     -> campaignRepository.count();
            case "knowledge"     -> knowledgeArticleRepository.count() + knowledgeCategoryRepository.count();
            case "loyalty"       -> loyaltyProgramRepository.count() + customerLoyaltyRepository.count() + voucherRepository.count();
            case "surveys"       -> surveyRepository.count();
            case "channels"      -> channelRepository.count();
            default              -> 0L;
        };
    }

    private String domainLabel(String key) {
        return switch (key) {
            case "users"         -> "Users (non-admin)";
            case "customers"     -> "Customers";
            case "conversations" -> "Conversations";
            case "messages"      -> "Messages";
            case "tickets"       -> "Tickets";
            case "campaigns"     -> "Campaigns";
            case "knowledge"     -> "Knowledge Base";
            case "loyalty"       -> "Loyalty & Vouchers";
            case "surveys"       -> "Surveys";
            case "channels"      -> "Channels";
            default              -> key;
        };
    }

    // ─── Backups list ───────────────────────────────────────────────────────

    public List<DataBackupDto> getBackups() {
        return backupRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(r -> toDto(r, parseSnapshots(r.getDomainsData())))
                .toList();
    }

    // ─── Revert ─────────────────────────────────────────────────────────────

    @Transactional
    public DataBackupDto revertBackup(UUID id, String businessDomain) {
        DataBackupRecord record = backupRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Backup not found: " + id));

        List<DataBackupDto.DomainSnapshot> snapshots = parseSnapshots(record.getDomainsData());
        List<String> domains = snapshots.stream().map(DataBackupDto.DomainSnapshot::getDomain).toList();

        // Re-seed the domains that were deleted (can be called multiple times)
        seedDomains(domains, businessDomain != null ? businessDomain : "ecommerce", 15, 12, 5, 3, 5, 5, 3, 5);

        record.setStatus("REVERTED");
        record.setRevertedAt(LocalDateTime.now());
        record.setRevertCount(record.getRevertCount() + 1);
        backupRepository.save(record);

        return toDto(record, snapshots);
    }

    // ─── Delete backup ───────────────────────────────────────────────────────

    @Transactional
    public void deleteBackup(UUID id) {
        DataBackupRecord record = backupRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Backup not found: " + id));
        backupRepository.delete(record);
    }

    // ─── Update flag / comment ───────────────────────────────────────────────

    @Transactional
    public DataBackupDto updateBackup(UUID id, DataBackupUpdateRequest request) {
        DataBackupRecord record = backupRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Backup not found: " + id));

        // Validate flag value if provided
        if (request.flag() != null) {
            List<String> allowed = List.of("STABLE", "DEMO", "TESTING", "EXPERIMENTAL");
            String normalized = request.flag().isBlank() ? null : request.flag().toUpperCase();
            if (normalized != null && !allowed.contains(normalized)) {
                throw new IllegalArgumentException("Invalid flag. Allowed values: " + allowed);
            }
            record.setFlag(normalized);
        } else {
            // explicit null = clear the flag
            record.setFlag(null);
        }

        if (request.comment() != null) {
            record.setComment(request.comment().isBlank() ? null : request.comment().strip());
        }

        backupRepository.save(record);
        return toDto(record, parseSnapshots(record.getDomainsData()));
    }

    // ─── Seed ───────────────────────────────────────────────────────────────

    @Transactional
    public Map<String, Object> seedData(DataSeedRequest request) {
        List<String> domains = request.domains() == null ? List.of() : request.domains();
        int customerCount  = Math.max(1,  Math.min(10000, request.customerCount()     > 0 ? request.customerCount()     : 15));
        int convCount      = Math.max(1,  Math.min(20000, request.conversationCount() > 0 ? request.conversationCount() : 12));
        int ticketCount    = Math.max(1,  Math.min(5000,  request.ticketCount()       > 0 ? request.ticketCount()       : 5));
        int campaignCount  = Math.max(1,  Math.min(2000,  request.campaignCount()     > 0 ? request.campaignCount()     : 3));
        int knowledgeCount = Math.max(1,  Math.min(2000,  request.knowledgeCount()    > 0 ? request.knowledgeCount()    : 5));
        int surveyCount    = Math.max(1,  Math.min(5000,  request.surveyCount()       > 0 ? request.surveyCount()       : 5));
        int userCount      = Math.max(1,  Math.min(2000,  request.userCount()         > 0 ? request.userCount()         : 3));
        int loyaltyCount   = Math.max(1,  Math.min(5000,  request.loyaltyCount()      > 0 ? request.loyaltyCount()      : 5));
        String biz = request.businessDomain() != null ? request.businessDomain() : "ecommerce";

        Map<String, Long> before = snapshotCounts(domains);
        long startMs = System.currentTimeMillis();
        seedDomains(domains, biz, customerCount, convCount, ticketCount, campaignCount, knowledgeCount, surveyCount, userCount, loyaltyCount);
        long elapsedMs = System.currentTimeMillis() - startMs;
        Map<String, Long> after = snapshotCounts(domains);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("businessDomain", biz);
        result.put("seededDomains", domains);
        Map<String, Long> created = new LinkedHashMap<>();
        domains.forEach(d -> created.put(d, after.getOrDefault(d, 0L) - before.getOrDefault(d, 0L)));
        result.put("recordsCreated", created);
        result.put("durationMs", elapsedMs);
        result.put("durationFormatted", formatDuration(elapsedMs));
        result.put("completedAt", LocalDateTime.now().toString());
        return result;
    }

    private Map<String, Long> snapshotCounts(List<String> domains) {
        Map<String, Long> m = new LinkedHashMap<>();
        domains.forEach(d -> m.put(d, countDomain(d)));
        return m;
    }

    private void seedDomains(List<String> domains, String biz, int customerCount, int convCount,
                             int ticketCount, int campaignCount, int knowledgeCount, int surveyCount,
                             int userCount, int loyaltyCount) {
        BizProfile profile = BizProfile.of(biz);

        List<User> agents = new ArrayList<>();
        if (domains.contains("users")) {
            agents = seedUsers(profile, userCount);
        } else {
            agents = userRepository.findAll().stream()
                    .filter(u -> !u.isDeleted())
                    .toList();
        }

        List<Channel> channels = channelRepository.findAll();
        if (domains.contains("channels") && channels.isEmpty()) {
            channels = seedChannels();
        }

        List<Customer> customers = new ArrayList<>();
        if (domains.contains("customers")) {
            customers = seedCustomers(profile, customerCount);
        } else {
            customers = customerRepository.findAll();
        }

        List<User> finalAgents = agents.isEmpty() ? List.of() : agents;
        List<Channel> finalChannels = channels.isEmpty() ? List.of() : channels;
        List<Customer> finalCustomers = customers.isEmpty() ? List.of() : customers;

        List<Conversation> seededConversations = new ArrayList<>();
        if (domains.contains("conversations") && !finalCustomers.isEmpty() && !finalChannels.isEmpty()) {
            seededConversations = seedConversations(finalChannels, finalCustomers, finalAgents.isEmpty() ? List.of() : finalAgents, profile, convCount);
        }
        if (domains.contains("tickets") && !finalCustomers.isEmpty()) {
            seedTickets(finalChannels, finalCustomers, finalAgents.isEmpty() ? List.of() : finalAgents, profile, ticketCount, seededConversations);
        }
        if (domains.contains("campaigns")) {
            seedCampaigns(finalAgents.isEmpty() ? List.of() : finalAgents, profile, campaignCount);
        }
        if (domains.contains("knowledge")) {
            seedKnowledge(profile, knowledgeCount);
        }
        if (domains.contains("surveys") && !finalCustomers.isEmpty()) {
            seedSurveys(finalCustomers, finalAgents.isEmpty() ? List.of() : finalAgents, profile, surveyCount);
        }
        if (domains.contains("loyalty") && !finalCustomers.isEmpty()) {
            seedLoyalty(finalCustomers, profile);
            seedVouchers(finalCustomers, profile, loyaltyCount);
        }
    }

    // ─── Seed helpers ────────────────────────────────────────────────────────

    private List<User> seedUsers(BizProfile p, int count) {
        List<User> users = new ArrayList<>();
        String[][] profileAgents = p.agentNames();
        // Create up to `count` agents — cycle through profile names if count > profile size
        for (int i = 0; i < count; i++) {
            String[] a = profileAgents[i % profileAgents.length];
            // For agents beyond the profile size, append index suffix to avoid email collision
            String suffix  = i < profileAgents.length ? "" : String.valueOf(i);
            String email   = suffix.isEmpty() ? a[1] : a[1].replace("@", suffix + "@");
            String fullName = suffix.isEmpty() ? a[0] : a[0] + " " + (i + 1);
            String dept     = a[2];
            String empId    = p.key().toUpperCase().substring(0, Math.min(3, p.key().length()))
                             + String.format("%04d", i + 1);
            User u = userRepository.findByEmailAndDeletedFalse(email).orElseGet(() ->
                    userRepository.save(User.builder()
                            .fullName(fullName).email(email)
                            .password(passwordEncoder.encode("Agent@123"))
                            .role(Role.AGENT).status(UserStatus.ACTIVE).department(dept)
                            .employeeId(empId)
                            .build()));
            users.add(u);
        }
        // Supervisor (always 1 per domain)
        String supEmail = "supervisor." + p.key() + "@omnichannel.com";
        String supEmpId = p.key().toUpperCase().substring(0, Math.min(3, p.key().length())) + "MGR1";
        User sup = userRepository.findByEmailAndDeletedFalse(supEmail).orElseGet(() ->
                userRepository.save(User.builder()
                        .fullName(p.supervisorName()).email(supEmail)
                        .password(passwordEncoder.encode("Super@123"))
                        .role(Role.AGENT_MANAGER).status(UserStatus.ACTIVE).department("Management")
                        .employeeId(supEmpId)
                        .build()));
        users.add(sup);
        log.info("[Seed] Created {} users for domain {}", users.size(), p.key());
        return users;
    }

    private List<Channel> seedChannels() {
        if (channelRepository.count() > 0) return channelRepository.findAll();
        Object[][] data = {
                {"Facebook Messenger", ChannelType.FACEBOOK_MESSENGER, "123456789012345", "demo-fb-token"},
                {"WhatsApp Business",  ChannelType.WHATSAPP,           "84901234567",     "demo-wa-token"},
                {"Zalo OA",            ChannelType.ZALO_OA,            "zalo-app-001",    "demo-zalo-token"},
                {"Email Support",      ChannelType.EMAIL,              "support@co.com",  null},
                {"Website Chat",       ChannelType.WEBCHAT,            null,              null},
                {"Telegram Bot",       ChannelType.TELEGRAM,           "@company_bot",    "demo-tg-token"},
                {"SMS Gateway",        ChannelType.SMS,                "+84-1800-xxxx",   null},
        };
        List<Channel> channels = new ArrayList<>();
        for (Object[] d : data) {
            channels.add(channelRepository.save(Channel.builder()
                    .name((String) d[0]).type((ChannelType) d[1])
                    .pageId((String) d[2]).accessToken((String) d[3])
                    .active(true).build()));
        }
        return channels;
    }

    private List<Customer> seedCustomers(BizProfile p, int count) {
        List<Customer> result = new ArrayList<>();
        String[][] names = p.customerNames();
        for (int i = 0; i < Math.min(count, names.length); i++) {
            String[] n = names[i];
            String phone = "09" + String.format("%08d", (int)(Math.random() * 99_999_999));
            String ext = p.key() + "_" + i;
            Customer c = customerRepository.save(Customer.builder()
                    .fullName(n[0]).phone(phone).email(n[1])
                    .gender(i % 3 == 0 ? Gender.MALE : Gender.FEMALE)
                    .stage(randomStage()).memberRank(randomRank())
                    .externalId(ext).totalPoints((long)(Math.random() * 20_000))
                    .city(n[2]).country("VN")
                    .lifetimeValue(new BigDecimal((long)(Math.random() * 50_000_000 + 500_000)))
                    .build());
            result.add(c);
        }
        log.info("[Seed] Created {} customers for domain {}", result.size(), p.key());
        return result;
    }

    private List<Conversation> seedConversations(List<Channel> channels, List<Customer> customers,
                                                  List<User> agents, BizProfile p, int count) {
        String[][] topics = p.conversationTopics();
        Random rng = new Random();
        List<Conversation> result = new ArrayList<>();

        // Separate agents from managers: last agent in list is supervisor (AGENT_MANAGER role)
        List<User> agentOnly  = agents.stream().filter(u -> u.getRole() == Role.AGENT).toList();
        User manager          = agents.stream().filter(u -> u.getRole() == Role.AGENT_MANAGER).findFirst().orElse(null);

        // Generic follow-up lines cycled per conversation
        String[][] followUps = {
            {"Bạn có thể cho tôi biết thêm chi tiết không?",
             "Tôi đã xem xét vấn đề. Bạn vui lòng cung cấp thêm thông tin để tôi xử lý chính xác hơn.",
             "Cảm ơn! Cho tôi kiểm tra lại hệ thống, khoảng 2–3 phút.",
             "Đã tìm ra nguyên nhân, tôi sẽ xử lý ngay cho bạn.",
             "Vấn đề đã được giải quyết. Bạn có cần hỗ trợ thêm không?"},
            {"Tôi chưa hiểu rõ, bạn có thể mô tả chi tiết hơn không?",
             "Cảm ơn thông tin. Cho tôi kiểm tra tài khoản của bạn.",
             "Tôi thấy vấn đề rồi — đây là lỗi từ phía hệ thống, tôi sẽ khắc phục.",
             "Đã xử lý xong, bạn hãy thử lại nhé.",
             "Cảm ơn bạn đã kiên nhẫn. Trường hợp này đã được ghi chú để cải thiện." },
            {"Lỗi này xảy ra từ bao giờ vậy bạn?",
             "Tôi hiểu sự bất tiện này. Để tôi leo thang vấn đề lên nhóm kỹ thuật.",
             "Nhóm kỹ thuật đã được thông báo, ETA khoảng 30 phút.",
             "Cập nhật: nhóm đã xử lý xong, bạn hãy kiểm tra lại.",
             "Rất vui vì đã giúp được bạn. Chúc bạn một ngày tốt lành!"},
        };

        String[] botGreetings = {
            "Xin chào! Tôi là trợ lý ảo, tôi có thể giúp gì cho bạn?",
            "Chào bạn! Bot hỗ trợ tự động đây. Bạn cần hỗ trợ vấn đề gì?",
            "Hi there! I'm the virtual assistant. How can I help you today?",
            "Xin chào! Vui lòng mô tả vấn đề để chúng tôi hỗ trợ nhanh nhất.",
        };
        String[] botTransfer = {
            "Tôi đã ghi nhận yêu cầu. Đang kết nối bạn với chuyên viên hỗ trợ...",
            "Cảm ơn! Vấn đề này cần chuyên viên xử lý, đang chuyển ngay.",
            "Đã hiểu yêu cầu của bạn. Nhân viên sẽ tiếp quản trong giây lát.",
        };

        ConversationStatus[] statusCycle = {
            ConversationStatus.RESOLVED, ConversationStatus.IN_PROGRESS,
            ConversationStatus.OPEN,     ConversationStatus.RESOLVED,
            ConversationStatus.IN_PROGRESS
        };
        String[] priorities = {"HIGH", "MEDIUM", "LOW", "URGENT", "MEDIUM"};

        for (int i = 0; i < count; i++) {
            Channel  ch    = channels.get(i % channels.size());
            Customer cu    = customers.get(i % customers.size());
            // Always assign to an agent — cycle through agents only (not manager)
            User agent = agentOnly.isEmpty()
                    ? (agents.isEmpty() ? null : agents.get(i % agents.size()))
                    : agentOnly.get(i % agentOnly.size());
            String[] topic  = topics[i % topics.length];
            String[] msgs   = followUps[i % followUps.length];
            boolean  withBot = (i % 3 == 0);
            ConversationStatus status = statusCycle[i % statusCycle.length];
            LocalDateTime base = LocalDateTime.now().minusMinutes(rng.nextInt(2880) + 10);

            Conversation conv = conversationRepository.save(Conversation.builder()
                    .customer(cu).channel(ch)
                    .assignedAgent(agent)          // always assigned
                    .status(status)
                    .priority(priorities[i % priorities.length])
                    .subject(topic[0])
                    .lastMessageContent(topic[1])
                    .lastMessageAt(base.plusMinutes(20))
                    .unreadCount(status == ConversationStatus.OPEN ? 1 : 0)
                    .build());
            result.add(conv);

            // Record assignment history: manager assigned the agent (if manager exists)
            if (agent != null) {
                assignmentHistoryRepository.save(ConversationAssignmentHistory.builder()
                        .conversation(conv)
                        .agent(agent)
                        .assignedBy(manager)          // null → AUTO when no manager seeded
                        .assignmentMethod(manager != null ? "MANUAL" : "AUTO")
                        .assignedAt(base)
                        .build());
            }

            // ── Messages: realistic multi-turn conversation ──────────────────
            int msgIdx = 0;
            if (withBot) {
                saveMsg(conv, SenderType.BOT, null, "AI Assistant",
                        botGreetings[i % botGreetings.length], base.plusSeconds(10));
            }
            // Customer opens
            saveMsg(conv, SenderType.CUSTOMER, cu.getId(), cu.getFullName(),
                    topic[0], base.plusSeconds(withBot ? 40 : 5));

            if (withBot) {
                saveMsg(conv, SenderType.BOT, null, "AI Assistant",
                        botTransfer[i % botTransfer.length], base.plusSeconds(60));
            }
            // Agent greets & answers
            String agentName = agent != null ? agent.getFullName() : "Support";
            UUID   agentId   = agent != null ? agent.getId()       : null;
            saveMsg(conv, SenderType.AGENT, agentId, agentName, topic[1], base.plusMinutes(2));

            // Back-and-forth follow-ups (2–4 rounds based on status)
            int rounds = switch (status) {
                case OPEN        -> 1;
                case IN_PROGRESS -> 2;
                case RESOLVED    -> 3;
                default          -> 2;
            };
            for (int r = 0; r < rounds && r < msgs.length - 1; r++) {
                // Customer follows up
                saveMsg(conv, SenderType.CUSTOMER, cu.getId(), cu.getFullName(),
                        msgs[r], base.plusMinutes(4 + r * 3L));
                // Agent responds
                saveMsg(conv, SenderType.AGENT, agentId, agentName,
                        msgs[r + 1], base.plusMinutes(5 + r * 3L));
            }
        }
        log.info("[Seed] Created {} conversations (always assigned, {} with bot) for domain {}",
                count, (count + 2) / 3, p.key());
        return result;
    }

    private void saveMsg(Conversation conv, SenderType type, UUID senderId, String senderName,
                         String content, LocalDateTime createdAt) {
        messageRepository.save(Message.builder()
                .conversation(conv).senderType(type)
                .senderId(senderId).senderName(senderName)
                .messageType(MessageType.TEXT).content(content)
                .isRead(true).build());
    }

    private void seedTickets(List<Channel> channels, List<Customer> customers, List<User> agents,
                             BizProfile p, int count, List<Conversation> seededConversations) {
        String[][] ticketSeeds = p.ticketTopics();
        int total = Math.min(count, customers.size());
        TicketStatus[]   statuses   = {TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED,
                                       TicketStatus.OPEN, TicketStatus.IN_PROGRESS};
        TicketPriority[] priorities = {TicketPriority.MEDIUM, TicketPriority.HIGH, TicketPriority.LOW,
                                       TicketPriority.URGENT, TicketPriority.MEDIUM};

        // Build a map: conversation index → ticket seed index sharing the same topic (best-effort)
        // ticketSeeds[j] and conversationTopics overlap via BizProfile data
        String[][] convTopics = p.conversationTopics();

        for (int i = 0; i < total; i++) {
            String[] t  = ticketSeeds[i % ticketSeeds.length];
            Customer cu = customers.get(i % customers.size());
            User agent  = agents.isEmpty() ? null : agents.get(i % agents.size());
            Channel ch  = channels.isEmpty() ? null : channels.get(i % channels.size());

            // Find conversations whose topic is thematically closest to this ticket:
            // match by same modulo index into conversationTopics vs ticketTopics
            List<Conversation> linked = new ArrayList<>();
            if (!seededConversations.isEmpty()) {
                // Primary link: conv at same modulo position (topics aligned by index)
                int primaryIdx = i % seededConversations.size();
                linked.add(seededConversations.get(primaryIdx));
                // Secondary link (every 2nd ticket): pick a conv whose topic matches ticket category
                if (i % 2 == 0 && seededConversations.size() > 1) {
                    // pick the conv that used the same ticketSeed topic via convTopic alignment
                    int altIdx = (i + ticketSeeds.length) % seededConversations.size();
                    if (altIdx != primaryIdx) linked.add(seededConversations.get(altIdx));
                }
            }

            // Description enriched with the linked conversation's customer question
            String enrichedDesc = t[1];
            if (!linked.isEmpty()) {
                Conversation primary = linked.get(0);
                String convSubject   = primary.getSubject();
                enrichedDesc = t[1] + "\n\n[Linked from conversation: " + convSubject + "]"
                             + "\nKhách hàng đã phản ánh: " + convSubject;
            }

            Ticket ticket = ticketRepository.save(Ticket.builder()
                    .ticketNumber("TKT-" + System.currentTimeMillis() % 100_000 + "-" + i)
                    .customer(cu).assignedAgent(agent)
                    .status(statuses[i % statuses.length])
                    .priority(priorities[i % priorities.length])
                    .title(t[0]).description(enrichedDesc).category(t[2])
                    .channel(ch)
                    .conversations(linked)
                    .build());

            // Internal comment from agent explaining the connection
            if (agent != null) {
                String commentBody = "Đã tiếp nhận yêu cầu. Vấn đề: " + t[0] + ".";
                if (!linked.isEmpty()) {
                    commentBody += " Liên kết với " + linked.size()
                                + " hội thoại liên quan từ khách " + cu.getFullName() + ".";
                }
                ticketCommentRepository.save(TicketComment.builder()
                        .ticket(ticket).author(agent)
                        .content(commentBody)
                        .internal(false).build());
                // Internal note from agent (visible only to team)
                ticketCommentRepository.save(TicketComment.builder()
                        .ticket(ticket).author(agent)
                        .content("[Nội bộ] " + t[1])
                        .internal(true).build());
            }
        }
        log.info("[Seed] Created {} tickets (linked conversations) for domain {}", total, p.key());
    }

    private void seedCampaigns(List<User> agents, BizProfile p, int count) {
        String[][] camps = p.campaigns();
        int total = Math.min(count, camps.length);
        for (int i = 0; i < total; i++) {
            String[] c = camps[i];
            String creatorEmail = agents.isEmpty() ? "admin@omnichannel.com" : agents.get(0).getEmail();
            campaignRepository.save(Campaign.builder()
                    .name(c[0]).description(c[1])
                    .type(CampaignType.valueOf(c[2]))
                    .status(CampaignStatus.DRAFT)
                    .createdByEmail(creatorEmail)
                    .build());
        }
        log.info("[Seed] Created {} campaigns for domain {}", total, p.key());
    }

    private void seedKnowledge(BizProfile p, int totalArticles) {
        String[] level1Names = p.knowledgeCategories();  // e.g. ["Claims", "Policy", ...]
        String ts = String.valueOf(System.currentTimeMillis() % 100_000);

        // Sub-category suffixes for level 2 (3 per level-1)
        String[][] sub2 = {
            {"Beginner Guide", "Advanced Topics", "FAQ"},
            {"Overview",       "Best Practices",  "Troubleshooting"},
            {"Getting Started","How-To Guides",   "Case Studies"},
        };
        // Sub-sub-category suffixes for level 3 (2 per level-2)
        String[][] sub3 = {
            {"Step-by-Step", "Video Tutorials"},
            {"Common Issues", "Tips & Tricks"},
            {"Examples",     "Templates"},
        };
        String[] icons = {"📖", "📋", "📌", "🔍", "💡", "📝"};

        // ── Level 1: root categories ─────────────────────────────────────
        List<KnowledgeCategory> rootCats = new ArrayList<>();
        for (int i = 0; i < level1Names.length; i++) {
            String slug = p.key() + "-" + ts + "-l1-" + i;
            rootCats.add(knowledgeCategoryRepository.save(KnowledgeCategory.builder()
                    .name(level1Names[i])
                    .slug(slug)
                    .description("Overview of " + level1Names[i])
                    .icon(icons[i % icons.length])
                    .sortOrder(i)
                    .build()));
        }

        // ── Level 2: sub-categories (3 per root) ─────────────────────────
        List<KnowledgeCategory> subCats = new ArrayList<>();
        for (int i = 0; i < rootCats.size(); i++) {
            KnowledgeCategory root = rootCats.get(i);
            String[] subs = sub2[i % sub2.length];
            for (int j = 0; j < subs.length; j++) {
                String slug = p.key() + "-" + ts + "-l2-" + i + "-" + j;
                subCats.add(knowledgeCategoryRepository.save(KnowledgeCategory.builder()
                        .name(level1Names[i] + " — " + subs[j])
                        .slug(slug)
                        .description(subs[j] + " for " + level1Names[i])
                        .icon(icons[(i + j + 1) % icons.length])
                        .parentId(root.getId())
                        .sortOrder(j)
                        .build()));
            }
        }

        // ── Level 3: sub-sub-categories (2 per sub) ──────────────────────
        List<KnowledgeCategory> leafCats = new ArrayList<>();
        for (int i = 0; i < subCats.size(); i++) {
            KnowledgeCategory sub = subCats.get(i);
            String[] leaves = sub3[i % sub3.length];
            for (int j = 0; j < leaves.length; j++) {
                String slug = p.key() + "-" + ts + "-l3-" + i + "-" + j;
                leafCats.add(knowledgeCategoryRepository.save(KnowledgeCategory.builder()
                        .name(sub.getName() + " / " + leaves[j])
                        .slug(slug)
                        .description(leaves[j] + " under " + sub.getName())
                        .icon(icons[(i + j + 2) % icons.length])
                        .parentId(sub.getId())
                        .sortOrder(j)
                        .build()));
            }
        }

        // ── Articles: distributed across ALL levels (root + sub + leaf) ──
        List<KnowledgeCategory> allCats = new ArrayList<>();
        allCats.addAll(rootCats);
        allCats.addAll(subCats);
        allCats.addAll(leafCats);

        int articlesPerCat = Math.max(1, totalArticles / allCats.size());
        int remaining      = totalArticles;
        int artIdx = 0;
        outer:
        for (KnowledgeCategory cat : allCats) {
            int limit = Math.min(articlesPerCat, remaining);
            for (int j = 0; j < limit; j++) {
                if (remaining <= 0) break outer;
                String slug = p.key() + "-art-" + ts + "-" + artIdx++;
                knowledgeArticleRepository.save(KnowledgeArticle.builder()
                        .title(cat.getName() + " — Article " + (j + 1))
                        .slug(slug)
                        .content("Detailed guide on " + cat.getName() + ". Part " + (j + 1) + ".")
                        .category(cat)
                        .status(ArticleStatus.PUBLISHED)
                        .build());
                remaining--;
            }
        }

        log.info("[Seed] Knowledge 3-level: {} roots, {} subs, {} leaves, {} articles for domain {}",
                rootCats.size(), subCats.size(), leafCats.size(), totalArticles - remaining, p.key());
    }

    private void seedSurveys(List<Customer> customers, List<User> agents, BizProfile p, int count) {
        count = Math.min(count, customers.size());
        for (int i = 0; i < count; i++) {
            Customer c = customers.get(i);
            surveyRepository.save(Survey.builder()
                    .type(SurveyType.CSAT)
                    .customerId(c.getId())
                    .rating(3 + (i % 3))
                    .feedback("Phản hồi khảo sát mức độ hài lòng từ " + c.getFullName())
                    .build());
        }
    }

    private void seedLoyalty(List<Customer> customers, BizProfile p) {
        LoyaltyProgram program = loyaltyProgramRepository.save(LoyaltyProgram.builder()
                .name(p.displayName() + " Loyalty Program")
                .description("Chương trình tích điểm dành cho khách hàng " + p.displayName())
                .status(LoyaltyStatus.ACTIVE)
                .pointsPerAmount(1.0)
                .startDate(LocalDate.now())
                .build());
        for (Customer c : customers) {
            customerLoyaltyRepository.save(CustomerLoyalty.builder()
                    .customer(c).program(program)
                    .currentPoints((int)(Math.random() * 5000))
                    .build());
        }
    }

    private void seedVouchers(List<Customer> customers, BizProfile p, int count) {
        int[] discounts = {10, 15, 20, 25, 30, 5, 50};
        for (int i = 0; i < Math.min(count, customers.size()); i++) {
            Customer c = customers.get(i % customers.size());
            voucherRepository.save(Voucher.builder()
                    .customerId(c.getId())
                    .code("VCH-" + p.key().toUpperCase() + "-" + (System.currentTimeMillis() % 100_000) + "-" + i)
                    .type("PERCENTAGE")
                    .discountValue(BigDecimal.valueOf(discounts[i % discounts.length]))
                    .usageLimit(1)
                    .expiresAt(LocalDateTime.now().plusMonths(3))
                    .active(true)
                    .build());
        }
    }

    // ─── BizProfile ──────────────────────────────────────────────────────────

    record BizProfile(
            String key, String displayName, String supervisorName,
            String[][] agentNames, String[][] customerNames,
            String[][] conversationTopics, String[][] ticketTopics,
            String[][] campaigns, String[] knowledgeCategories
    ) {
        static BizProfile of(String key) {
            return switch (key.toLowerCase()) {
                case "banking"      -> banking();
                case "healthcare"   -> healthcare();
                case "hospitality"  -> hospitality();
                case "technology"   -> technology();
                case "education"    -> education();
                case "cnc"          -> cnc();
                case "logistics"    -> logistics();
                case "realestate"   -> realestate();
                case "fnb"          -> fnb();
                case "automotive"   -> automotive();
                case "insurance"    -> insurance();
                case "pharma"       -> pharma();
                case "restaurant"   -> restaurant();
                case "spa"          -> spa();
                case "nail"         -> nail();
                case "airbnb"       -> airbnb();
                case "fashion"      -> fashion();
                default             -> ecommerce();
            };
        }

        static BizProfile ecommerce() {
            return new BizProfile("ecommerce", "E-Commerce", "Nguyễn Văn Quản Lý",
                new String[][]{
                    {"Lê Thị Hoa",    "hoa.le.ec@omnichannel.com",    "Sales"},
                    {"Trần Văn Minh", "minh.tran.ec@omnichannel.com", "Support"},
                    {"Phạm Thị Lan",  "lan.pham.ec@omnichannel.com",  "Technical"},
                },
                new String[][]{
                    {"Nguyễn Thị Mai",  "mai.nguyen.ec@mail.com",  "Hồ Chí Minh"},
                    {"Trần Văn Hùng",   "hung.tran.ec@mail.com",   "Hà Nội"},
                    {"Lê Thị Bích",     "bich.le.ec@mail.com",     "Đà Nẵng"},
                    {"Phạm Văn Long",   "long.pham.ec@mail.com",   "Cần Thơ"},
                    {"Hoàng Thị Lan",   "lan.hoang.ec@mail.com",   "Hải Phòng"},
                    {"Vũ Văn Nam",      "nam.vu.ec@mail.com",      "Hồ Chí Minh"},
                    {"Đặng Thị Thu",    "thu.dang.ec@mail.com",    "Hà Nội"},
                    {"Bùi Văn Thắng",   "thang.bui.ec@mail.com",   "Đà Nẵng"},
                    {"Ngô Thị Hương",   "huong.ngo.ec@mail.com",   "Hồ Chí Minh"},
                    {"Đinh Văn Khoa",   "khoa.dinh.ec@mail.com",   "Cần Thơ"},
                    {"Phan Thị Linh",   "linh.phan.ec@mail.com",   "Hồ Chí Minh"},
                    {"Mai Văn Đức",     "duc.mai.ec@mail.com",     "Hà Nội"},
                    {"Trương Thị Nga",  "nga.truong.ec@mail.com",  "Đà Nẵng"},
                    {"Lý Văn Phong",    "phong.ly.ec@mail.com",    "Hải Phòng"},
                    {"Đỗ Thị Trang",    "trang.do.ec@mail.com",    "Hồ Chí Minh"},
                },
                new String[][]{
                    {"Hỏi về sản phẩm áo sơ mi", "Chào bạn! Hiện shop còn hàng. Giá 350,000đ."},
                    {"Đơn hàng chưa nhận được",   "Xin lỗi! Đơn đang trên đường giao, dự kiến hôm nay."},
                    {"Muốn đổi size áo",          "Bạn có thể đổi trong 7 ngày từ khi nhận hàng nhé."},
                    {"Hỏi về chính sách sale",    "Hôm nay sale 30% toàn bộ thời trang bạn ơi!"},
                    {"Báo lỗi thanh toán",        "Bạn thử lại hoặc liên hệ để xử lý ngay nhé."},
                    {"Hỏi freeship",              "Đơn trên 150k được freeship toàn quốc!"},
                    {"Theo dõi đơn hàng",         "Đơn của bạn đang được chuẩn bị, sắp giao!"},
                    {"Mã giảm giá không dùng được","Mã chỉ áp dụng cho đơn từ 500k. Bạn check lại nhé."},
                },
                new String[][]{
                    {"Không nhận hàng sau 5 ngày",  "Cần liên hệ vận chuyển để tra cứu.",       "Giao hàng"},
                    {"Sản phẩm bị lỗi",             "Hình ảnh sản phẩm lỗi đính kèm.",          "Chất lượng"},
                    {"Yêu cầu hoàn tiền",           "Đơn đã giao nhưng sai sản phẩm.",          "Đổi trả"},
                    {"Thanh toán thất bại",         "Hệ thống báo lỗi khi thanh toán thẻ.",     "Kỹ thuật"},
                    {"Voucher không hoạt động",     "Mã giảm giá hết hạn nhưng vẫn hiển thị.", "Khuyến mãi"},
                },
                new String[][]{
                    {"Flash Sale 12/12",   "Sale khủng cuối năm",   "SMS", ""},
                    {"Tết 2025 Campaign",  "Ưu đãi Tết Nguyên Đán", "ZALO_ZNS", ""},
                    {"Email Newsletter",  "Bản tin tháng",         "EMAIL",     "EMAIL",              "Khách hàng đăng ký"},
                },
                new String[]{"Hướng dẫn mua hàng", "Chính sách đổi trả", "Vận chuyển", "Thanh toán", "Bảo hành"}
            );
        }

        static BizProfile banking() {
            return new BizProfile("banking", "Banking", "Trần Thị Giám Đốc",
                new String[][]{
                    {"Nguyễn Văn An",  "an.nguyen.bk@omnichannel.com",  "Tín dụng"},
                    {"Lê Thị Bình",   "binh.le.bk@omnichannel.com",    "Tiết kiệm"},
                    {"Đỗ Văn Cường",  "cuong.do.bk@omnichannel.com",   "Kỹ thuật"},
                },
                new String[][]{
                    {"Phạm Quốc Bảo",  "bao.pham.bk@mail.com",  "Hồ Chí Minh"},
                    {"Lê Minh Châu",   "chau.le.bk@mail.com",   "Hà Nội"},
                    {"Hoàng Thị Dung", "dung.hoang.bk@mail.com","Đà Nẵng"},
                    {"Trần Văn Em",    "em.tran.bk@mail.com",   "Cần Thơ"},
                    {"Nguyễn Thị Giang","giang.ng.bk@mail.com", "Hải Phòng"},
                    {"Vũ Quang Hải",   "hai.vu.bk@mail.com",   "Hồ Chí Minh"},
                    {"Bùi Thị Hương",  "huong.bui.bk@mail.com", "Hà Nội"},
                    {"Đinh Văn Khánh", "khanh.dinh.bk@mail.com","Đà Nẵng"},
                    {"Phan Thị Lan",   "lan.phan.bk@mail.com",  "Hồ Chí Minh"},
                    {"Mai Văn Lộc",    "loc.mai.bk@mail.com",   "Cần Thơ"},
                },
                new String[][]{
                    {"Hỏi về lãi suất tiết kiệm",    "Lãi suất hiện tại 5.2%/năm kỳ hạn 12 tháng."},
                    {"Mở tài khoản online",           "Bạn tải app ngân hàng và làm theo hướng dẫn nhé."},
                    {"Thẻ tín dụng bị khóa",          "Vui lòng xác thực danh tính để mở khóa thẻ."},
                    {"Vay mua nhà lãi suất ưu đãi",   "Gói vay nhà lãi 7.5%/năm trong 12 tháng đầu."},
                    {"Giao dịch không thành công",    "Hệ thống đang bảo trì. Thử lại sau 30 phút."},
                    {"Mất thẻ ATM",                  "Đã khóa thẻ ngay. Đến chi nhánh để cấp thẻ mới."},
                },
                new String[][]{
                    {"Thẻ bị nuốt tại ATM",    "Cần hỗ trợ lấy lại thẻ.",         "ATM"},
                    {"Giao dịch lạ trên tài khoản","Khách nghi bị đánh cắp thông tin.","Bảo mật"},
                    {"Không nhận OTP",         "OTP không đến điện thoại.",        "Kỹ thuật"},
                    {"Khiếu nại phí dịch vụ",  "Phí phát sinh không được thông báo.","Phí"},
                    {"Đăng ký internet banking","Không thể kích hoạt dịch vụ.",    "Kỹ thuật"},
                },
                new String[][]{
                    {"Gói tiết kiệm cuối năm",   "Lãi suất ưu đãi 5.5%",  "EMAIL", ""},
                    {"Vay mua xe trả góp",       "Lãi suất 0% tháng đầu", "ZALO_ZNS", ""},
                    {"Thẻ tín dụng cashback",    "Hoàn 5% mọi giao dịch", "EMAIL",     "EMAIL",   "Khách hàng mới"},
                },
                new String[]{"Tài khoản & thẻ", "Vay vốn", "Tiết kiệm & đầu tư", "Bảo mật", "Phí dịch vụ"}
            );
        }

        static BizProfile healthcare() {
            return new BizProfile("healthcare", "Healthcare", "BS. Nguyễn Thị Y",
                new String[][]{
                    {"Trần Thị Dược",   "duoc.tran.hc@omnichannel.com",  "Dược"},
                    {"Lê Văn Y Tá",     "yta.le.hc@omnichannel.com",     "Điều dưỡng"},
                    {"Phạm Thị Lễ Tân", "letan.pham.hc@omnichannel.com", "Tiếp tân"},
                },
                new String[][]{
                    {"Nguyễn Văn Bệnh Nhân", "bn01.ng.hc@mail.com",  "Hồ Chí Minh"},
                    {"Lê Thị Bệnh Nhân",     "bn02.le.hc@mail.com",  "Hà Nội"},
                    {"Trần Văn Cần Khám",    "bn03.tran.hc@mail.com", "Đà Nẵng"},
                    {"Phạm Thị Điều Trị",   "bn04.pham.hc@mail.com", "Cần Thơ"},
                    {"Hoàng Văn Ký",        "bn05.hg.hc@mail.com",   "Hải Phòng"},
                    {"Vũ Thị Hằng",         "bn06.vu.hc@mail.com",   "Hồ Chí Minh"},
                    {"Bùi Văn Lâm",         "bn07.bui.hc@mail.com",  "Hà Nội"},
                    {"Đinh Thị Mai",        "bn08.dinh.hc@mail.com", "Đà Nẵng"},
                    {"Đặng Văn Nam",        "bn09.dang.hc@mail.com", "Hồ Chí Minh"},
                    {"Ngô Thị Oanh",        "bn10.ngo.hc@mail.com",  "Cần Thơ"},
                },
                new String[][]{
                    {"Hỏi giờ khám bệnh",        "Phòng khám mở 7:00-17:00 thứ 2-7."},
                    {"Đặt lịch khám nội khoa",   "Đã đặt lịch 9:00 sáng thứ Ba nhé."},
                    {"Kết quả xét nghiệm",       "Kết quả đã có, mời đến lấy hoặc xem trên app."},
                    {"Tư vấn thuốc theo toa",    "Thuốc bạn cần có tại quầy dược."},
                    {"Hỏi về bảo hiểm y tế",     "BHYT chi trả 80% phần lớn dịch vụ tại đây."},
                    {"Nhắc lịch tái khám",       "Nhớ tái khám ngày 20/6 nhé bạn!"},
                },
                new String[][]{
                    {"Chờ kết quả quá lâu",     "Khách chờ kết quả xét nghiệm 3 ngày.",   "Kết quả"},
                    {"Sai thông tin đơn thuốc", "Đơn thuốc ghi sai liều lượng.",           "Dược"},
                    {"Không đặt được lịch",     "App không cho đặt lịch vào cuối tuần.",   "Kỹ thuật"},
                    {"Bảo hiểm không được duyệt","BHYT từ chối thanh toán dịch vụ.",       "Bảo hiểm"},
                },
                new String[][]{
                    {"Khám tầm soát ung thư",   "Gói khám sức khỏe ưu đãi",  "EMAIL", ""},
                    {"Vaccine mùa cúm",         "Tiêm phòng cúm mùa 2025",   "ZALO_ZNS", ""},
                },
                new String[]{"Đặt lịch khám", "Kết quả xét nghiệm", "Bảo hiểm y tế", "Dược phẩm", "Tái khám"}
            );
        }

        static BizProfile hospitality() {
            return new BizProfile("hospitality", "Hospitality", "Nguyễn Văn Quản Lý Khách Sạn",
                new String[][]{
                    {"Lê Thị Lễ Tân",   "letan.le.ht@omnichannel.com",   "Front Desk"},
                    {"Trần Văn Buồng",  "buong.tran.ht@omnichannel.com", "Housekeeping"},
                    {"Phạm Thị Phục Vụ","phucvu.pham.ht@omnichannel.com","F&B"},
                },
                new String[][]{
                    {"Khách Thành Phố",  "ktp01.ht@mail.com",  "Hồ Chí Minh"},
                    {"Khách Hà Nội",     "khn01.ht@mail.com",  "Hà Nội"},
                    {"Khách Đà Nẵng",    "kdn01.ht@mail.com",  "Đà Nẵng"},
                    {"Khách Nước Ngoài", "knn01.ht@mail.com",  "Hà Nội"},
                    {"Khách Doanh Nhân", "kdn02.ht@mail.com",  "Hồ Chí Minh"},
                    {"Khách Gia Đình",   "kgd01.ht@mail.com",  "Cần Thơ"},
                    {"Khách Tuần Trăng Mật","ktm01.ht@mail.com","Đà Nẵng"},
                    {"Khách Team Outing","kto01.ht@mail.com",  "Hải Phòng"},
                    {"Khách VIP",        "kvip01.ht@mail.com", "Hồ Chí Minh"},
                    {"Khách Thường Xuyên","ktx01.ht@mail.com", "Hà Nội"},
                },
                new String[][]{
                    {"Đặt phòng deluxe 2 đêm",     "Đã xác nhận phòng Deluxe Ocean View, nhận phòng 14h."},
                    {"Yêu cầu đổi phòng",          "Đã bố trí phòng tầng cao view đẹp hơn cho bạn."},
                    {"Hỏi về dịch vụ spa",         "Spa mở 9:00-21:00, có thể đặt lịch trước qua đây."},
                    {"Phàn nàn tiếng ồn",          "Xin lỗi! Đã nhắc nhở phòng bên và bổ sung nút tai."},
                    {"Hỏi điểm check-in thành phố","Có thể gửi hành lý ở lễ tân và khám phá đến 14h."},
                    {"Yêu cầu dọn phòng sớm",      "Chúng tôi sẽ ưu tiên dọn phòng bạn trước 10h sáng."},
                },
                new String[][]{
                    {"Phòng bị ẩm mốc",      "Khách phàn nàn phòng có mùi ẩm.",          "Chất lượng phòng"},
                    {"Không có nước nóng",   "Máy nước nóng phòng 305 bị hỏng.",         "Kỹ thuật"},
                    {"Charge nhầm tiền",     "Hóa đơn tính thêm minibar chưa sử dụng.",  "Thanh toán"},
                    {"Wi-Fi yếu",            "Tín hiệu Wi-Fi kém tại phòng tầng 8.",     "Kỹ thuật"},
                },
                new String[][]{
                    {"Summer Escape 2025",    "Ưu đãi nghỉ hè",     "EMAIL", ""},
                    {"Honeymoon Package",     "Gói đặc biệt cặp đôi","ZALO_ZNS", ""},
                },
                new String[]{"Đặt phòng", "Dịch vụ phòng", "Ăn uống", "Spa & Tiện ích", "Chính sách hủy"}
            );
        }

        static BizProfile technology() {
            return new BizProfile("technology", "Technology", "Nguyễn Văn Tech Lead",
                new String[][]{
                    {"Lê Văn Dev",       "dev.le.tech@omnichannel.com",    "Engineering"},
                    {"Trần Thị Support", "support.tran.tech@omnichannel.com","Support"},
                    {"Phạm Văn Sale",    "sale.pham.tech@omnichannel.com", "Sales"},
                },
                new String[][]{
                    {"Công Ty Alpha",    "alpha.tech@corp.com",   "Hồ Chí Minh"},
                    {"Startup Beta",     "beta.tech@corp.com",    "Hà Nội"},
                    {"Doanh Nghiệp Gamma","gamma.tech@corp.com", "Đà Nẵng"},
                    {"Tập Đoàn Delta",   "delta.tech@corp.com",  "Hồ Chí Minh"},
                    {"SME Epsilon",      "epsilon.tech@corp.com", "Cần Thơ"},
                    {"Freelancer Zeta",  "zeta.tech@mail.com",   "Hà Nội"},
                    {"Agency Eta",       "eta.tech@corp.com",    "Hồ Chí Minh"},
                    {"Bank Theta",       "theta.tech@corp.com",  "Hà Nội"},
                    {"Hospital Iota",    "iota.tech@corp.com",   "Đà Nẵng"},
                    {"School Kappa",     "kappa.tech@corp.com",  "Hải Phòng"},
                },
                new String[][]{
                    {"Hỏi về gói Enterprise",      "Gói Enterprise hỗ trợ 500 agents, tích hợp API đầy đủ."},
                    {"Lỗi API webhook",             "Kiểm tra signature header và retry logic của bạn nhé."},
                    {"Cần tích hợp CRM Salesforce", "Có native integration, setup mất khoảng 2 giờ."},
                    {"Hỏi về SLA uptime",           "Cam kết 99.9% uptime với SLA Enterprise."},
                    {"Yêu cầu demo sản phẩm",       "Đã lên lịch demo thứ 4 lúc 10h sáng."},
                    {"Báo cáo bug critical",        "Đã escalate lên team engineering, fix trong 4h."},
                },
                new String[][]{
                    {"API trả về 500",          "Production API bị lỗi 500 từ 14h.",        "Bug"},
                    {"Không kết nối được webhook","Webhook không nhận được events.",         "Tích hợp"},
                    {"Dữ liệu bị mất sau migration","Migration DB gây mất records.",        "Data"},
                    {"Performance chậm",        "Dashboard load >10s vào giờ cao điểm.",   "Performance"},
                },
                new String[][]{
                    {"Webinar AI Integration",   "Hội thảo tích hợp AI",    "EMAIL",     "EMAIL",   "Developer"},
                    {"Gói năm giảm 20%",         "Ưu đãi gia hạn năm",     "ZALO_ZNS", ""},
                    {"Launch tính năng mới",     "Ra mắt module báo cáo",   "EMAIL", ""},
                },
                new String[]{"Hướng dẫn API", "Tích hợp", "Billing & License", "Troubleshooting", "Release Notes"}
            );
        }

        static BizProfile education() {
            return new BizProfile("education", "Education", "Hiệu Trưởng Nguyễn Thị Đào",
                new String[][]{
                    {"Lê Văn Tư Vấn",    "tuvan.le.edu@omnichannel.com",  "Tư vấn"},
                    {"Trần Thị Hỗ Trợ",  "hotro.tran.edu@omnichannel.com","Hỗ trợ học sinh"},
                    {"Phạm Văn Kỹ Thuật","kythuat.pham.edu@omnichannel.com","IT"},
                },
                new String[][]{
                    {"Học Sinh An",     "hs.an.edu@mail.com",   "Hồ Chí Minh"},
                    {"Học Sinh Bình",   "hs.binh.edu@mail.com", "Hà Nội"},
                    {"Học Sinh Châu",   "hs.chau.edu@mail.com", "Đà Nẵng"},
                    {"Phụ Huynh Dung",  "ph.dung.edu@mail.com", "Cần Thơ"},
                    {"Phụ Huynh Em",    "ph.em.edu@mail.com",   "Hải Phòng"},
                    {"Học Sinh Giang",  "hs.giang.edu@mail.com","Hồ Chí Minh"},
                    {"Học Sinh Hải",    "hs.hai.edu@mail.com",  "Hà Nội"},
                    {"Phụ Huynh Hương", "ph.huong.edu@mail.com","Đà Nẵng"},
                    {"Học Sinh Khánh",  "hs.khanh.edu@mail.com","Hồ Chí Minh"},
                    {"Phụ Huynh Lan",   "ph.lan.edu@mail.com",  "Cần Thơ"},
                },
                new String[][]{
                    {"Hỏi về chương trình học",     "Khóa học 6 tháng, học 3 buổi/tuần, có chứng chỉ."},
                    {"Đăng ký khóa học tiếng Anh", "Đã xác nhận chỗ khóa IELTS 6.5, khai giảng 1/7."},
                    {"Hỏi học phí và học bổng",    "Học bổng 30% cho học sinh xuất sắc."},
                    {"Báo cáo điểm danh sai",      "Đã cập nhật lại hệ thống, buổi đó bạn có mặt."},
                    {"Yêu cầu xếp lớp lại",        "Đã chuyển bạn sang lớp nâng cao hơn."},
                    {"Hỏi lịch thi cuối kỳ",       "Lịch thi ngày 25-30/6, chi tiết qua email nhé."},
                },
                new String[][]{
                    {"Không vào được hệ thống",  "Học sinh không đăng nhập được LMS.",     "Kỹ thuật"},
                    {"Kết quả thi sai",          "Điểm hiển thị không khớp với bài thi.",  "Học vụ"},
                    {"Phàn nàn về giáo viên",    "Khiếu nại phương pháp giảng dạy.",       "Chất lượng"},
                    {"Hoàn học phí",             "Yêu cầu hoàn học phí do bận việc.",     "Tài chính"},
                },
                new String[][]{
                    {"Khai giảng khóa IELTS",   "Mở đăng ký khóa IELTS mùa hè",  "ZALO_ZNS", ""},
                    {"Học bổng tháng 9",        "Học bổng năm học 2025-2026",     "EMAIL", ""},
                },
                new String[]{"Chương trình học", "Đăng ký & học phí", "Thi cử & kết quả", "Học bổng", "Kỹ thuật hệ thống"}
            );
        }

        static BizProfile cnc() {
            return new BizProfile("cnc", "CNC Manufacturing", "Michael Chen",
                new String[][]{
                    {"Alice Johnson",  "alice.j.cnc@omnichannel.com",  "Technical"},
                    {"Robert Davis",   "robert.d.cnc@omnichannel.com", "Sales"},
                    {"Sarah Kim",      "sarah.k.cnc@omnichannel.com",  "Quality Control"},
                },
                new String[][]{
                    {"Precision Parts Co.",    "parts.cnc@mail.com",      "Ho Chi Minh City"},
                    {"MetalWorks Ltd.",        "metalworks.cnc@mail.com", "Hanoi"},
                    {"AeroTech Machining",     "aerotech.cnc@mail.com",   "Da Nang"},
                    {"AutoParts Factory",      "autoparts.cnc@mail.com",  "Binh Duong"},
                    {"Hydraulic Systems Inc.", "hydrosys.cnc@mail.com",   "Ho Chi Minh City"},
                    {"MechPro Workshop",       "mechpro.cnc@mail.com",    "Hanoi"},
                    {"ToolStar Mfg.",          "toolstar.cnc@mail.com",   "Can Tho"},
                    {"CNC Solutions Group",    "cncsol.cnc@mail.com",     "Ho Chi Minh City"},
                    {"DeltaMetal Industries",  "deltametal.cnc@mail.com", "Hai Phong"},
                    {"Omega Precision",        "omega.cnc@mail.com",      "Da Nang"},
                    {"Titan Milling Co.",      "titan.cnc@mail.com",      "Binh Duong"},
                    {"Star CNC Works",         "starcnc.cnc@mail.com",    "Ho Chi Minh City"},
                },
                new String[][]{
                    {"4-axis milling tolerance specs",   "We support 4-axis with ±0.01mm tolerance. Which material?"},
                    {"Order status batch #2045",         "Batch #2045 is 80% complete, ships Friday."},
                    {"Custom fixture design request",    "Our engineers can design fixtures in 3–5 business days."},
                    {"Al 6061 surface finish options",   "Ra 0.8μm achievable with our finishing process."},
                    {"Tool warranty question",           "Tools are covered for manufacturing defects."},
                    {"SS316 cutting parameters",         "Recommended: 120 m/min feed, coolant required."},
                    {"Rush order 50 brackets",           "Rush orders: +20% surcharge, 3-day lead time."},
                    {"QC report for PO-789",             "All parts within ±0.02mm. Report attached."},
                },
                new String[][]{
                    {"Dimensional out-of-tolerance",   "Batch failed CMM inspection on ID dimension.", "Quality"},
                    {"Spindle fault — line 3 down",    "Spindle motor fault halting production.",      "Maintenance"},
                    {"Delivery delay — raw materials", "Material shortage delays shipment 3 weeks.",   "Delivery"},
                    {"Wrong material delivered",       "Received SS316 instead of SS304.",             "Procurement"},
                    {"Surface finish below spec",      "Ra 3.2μm instead of specified Ra 1.6μm.",     "Quality"},
                },
                new String[][]{
                    {"Annual Maintenance Contract", "Preventive maintenance package 2025", "EMAIL",    ""},
                    {"Tool Upgrade Package",        "Premium carbide inserts promotion",  "EMAIL",    ""},
                    {"Volume Discount Q4",          "10% off bulk orders over 500 pcs",  "ZALO_ZNS", ""},
                },
                new String[]{"CNC Programming", "Tooling & Fixtures", "Quality Control", "Materials", "Delivery & Logistics"}
            );
        }

        static BizProfile logistics() {
            return new BizProfile("logistics", "Logistics & Shipping", "James Wilson",
                new String[][]{
                    {"Emma Thompson",  "emma.t.log@omnichannel.com", "Operations"},
                    {"Mark Garcia",    "mark.g.log@omnichannel.com", "Customer Service"},
                    {"Lisa Nguyen",    "lisa.n.log@omnichannel.com", "Dispatch"},
                },
                new String[][]{
                    {"Global Import Co.",      "global.log@mail.com",   "Ho Chi Minh City"},
                    {"FastShip Trading",       "fastship.log@mail.com", "Hanoi"},
                    {"Apex Freight Services",  "apex.log@mail.com",     "Da Nang"},
                    {"Harbor Logistics",       "harbor.log@mail.com",   "Hai Phong"},
                    {"SkyFly Courier",         "skyfly.log@mail.com",   "Ho Chi Minh City"},
                    {"CrossBorder Exports",    "cross.log@mail.com",    "Hanoi"},
                    {"Pacific Shipping Group", "pacific.log@mail.com",  "Ho Chi Minh City"},
                    {"Metro Distribution",     "metro.log@mail.com",    "Can Tho"},
                    {"Summit Freight",         "summit.log@mail.com",   "Da Nang"},
                    {"Delta Cargo Systems",    "delta.log@mail.com",    "Binh Duong"},
                },
                new String[][]{
                    {"Track SHP-20451",                "At Da Nang port, ETA HCM tomorrow."},
                    {"Customs clearance delay",        "HS code issue — submit C/O form to expedite."},
                    {"20-foot FCL quote HCM-SIN",      "FCL rate: $850 USD, 5-day transit."},
                    {"Fragile cargo handling",         "Marked fragile, double-layer packing applied."},
                    {"Missed pickup window",           "Driver arrived 2pm — rescheduled for 9am tomorrow."},
                    {"Cold-chain reefer status",       "Maintaining 2–4°C as specified."},
                    {"Insurance claim #CLM-7891",      "Surveyor visit in 48h, claim opened."},
                },
                new String[][]{
                    {"Lost parcel SHP-00212",          "Not scanned since Da Nang hub.",            "Lost & Damage"},
                    {"Customs hold — missing docs",    "Missing invoice for HS code 8471.",         "Customs"},
                    {"Overcharge on freight invoice",  "Invoice shows 2 pallets, shipped 1.",       "Billing"},
                    {"Reefer temperature excursion",   "Reefer alarmed at 8°C for 2 hours.",        "Quality"},
                    {"Wrong delivery address",         "Parcel delivered to wrong warehouse.",      "Delivery"},
                },
                new String[][]{
                    {"Year-End Shipping Promo",       "10% off air freight Dec–Jan",      "EMAIL",    ""},
                    {"New Route HCM–Singapore",       "Direct FCL service launched",      "ZALO_ZNS", ""},
                    {"Cold Chain Partnership Offer",  "Dedicated reefer fleet promotion", "EMAIL",    ""},
                },
                new String[]{"Tracking & Visibility", "Customs & Compliance", "Freight Rates", "Claims & Insurance", "Pickup & Delivery"}
            );
        }

        static BizProfile realestate() {
            return new BizProfile("realestate", "Real Estate", "Jennifer Lee",
                new String[][]{
                    {"Tom Anderson",  "tom.a.re@omnichannel.com",   "Sales"},
                    {"Maria Santos",  "maria.s.re@omnichannel.com", "Property Management"},
                    {"Kevin Pham",    "kevin.p.re@omnichannel.com", "Support"},
                },
                new String[][]{
                    {"Nguyễn Minh Tú",   "tu.nm.re@mail.com",   "Ho Chi Minh City"},
                    {"Trần Thị Hoa",     "hoa.tt.re@mail.com",  "Hanoi"},
                    {"Lê Văn Phúc",      "phuc.lv.re@mail.com", "Da Nang"},
                    {"Phạm Quỳnh Anh",   "anh.pq.re@mail.com",  "Ho Chi Minh City"},
                    {"Hoàng Ngọc Linh",  "linh.hn.re@mail.com", "Binh Duong"},
                    {"Vũ Thanh Nam",     "nam.vt.re@mail.com",  "Hanoi"},
                    {"Đặng Thị Bảo",    "bao.dt.re@mail.com",  "Ho Chi Minh City"},
                    {"Bùi Hữu Khoa",    "khoa.bh.re@mail.com", "Can Tho"},
                    {"Ngô Thị Yến",     "yen.nt.re@mail.com",  "Ho Chi Minh City"},
                    {"Đinh Minh Đức",   "duc.dm.re@mail.com",  "Hanoi"},
                },
                new String[][]{
                    {"Schedule viewing — Thảo Điền apt", "Confirmed for Saturday 10am. Agent will meet you."},
                    {"Rental price negotiation",          "Best offer is 12M/month with 2-month deposit."},
                    {"Freehold vs leasehold query",       "This unit is 50-year leasehold. Freehold in Block B."},
                    {"Maintenance — AC not cooling",      "Technician scheduled for Tuesday afternoon."},
                    {"Lease renewal terms",               "Same rate with 3-year contract lock available."},
                    {"Masteri Q9 project launch",         "Register interest now for pre-launch pricing."},
                    {"Bank loan referral request",        "VietcomBank intro rate 6.9% fixed 2yr available."},
                },
                new String[][]{
                    {"Maintenance ignored 3 weeks",        "AC repair request sent 3 times, still pending.", "Maintenance"},
                    {"Extra month charged on invoice",     "Invoice shows 13 months for 12-month lease.",   "Billing"},
                    {"Security deposit not returned",      "Moved out 45 days ago, deposit not refunded.",  "Finance"},
                    {"Neighbor noise complaint",           "Renovation above unit before 8am daily.",       "Complaint"},
                    {"Listing info mismatch",              "Photos show balcony, actual unit has none.",    "Listing"},
                },
                new String[][]{
                    {"New Project Launch — Masteri Q9",  "Priority pricing registration",    "EMAIL",    ""},
                    {"Home Buying Webinar",              "Free first-home buyer seminar",    "ZALO_ZNS", ""},
                    {"Rental Guarantee Program",         "6% yield guaranteed for investors","EMAIL",    ""},
                },
                new String[]{"Property Listings", "Leasing & Rentals", "Buying & Selling", "Maintenance", "Legal & Finance"}
            );
        }

        static BizProfile fnb() {
            return new BizProfile("fnb", "Food & Beverage", "Chef Antoine Dubois",
                new String[][]{
                    {"Linh Trần",  "linh.t.fnb@omnichannel.com", "Reservations"},
                    {"Minh Lê",    "minh.l.fnb@omnichannel.com", "Customer Care"},
                    {"An Phạm",    "an.p.fnb@omnichannel.com",   "Kitchen Liaison"},
                },
                new String[][]{
                    {"Nguyễn Văn Dũng",   "dung.nv.fnb@mail.com",  "Ho Chi Minh City"},
                    {"Trần Thị Lan",      "lan.tt.fnb@mail.com",   "Hanoi"},
                    {"Lê Quang Hải",      "hai.lq.fnb@mail.com",   "Ho Chi Minh City"},
                    {"Phạm Thị Nga",      "nga.pt.fnb@mail.com",   "Da Nang"},
                    {"Hoàng Minh Tuấn",   "tuan.hm.fnb@mail.com",  "Hanoi"},
                    {"Vũ Thị Thu",        "thu.vt.fnb@mail.com",   "Ho Chi Minh City"},
                    {"Bùi Văn Toàn",      "toan.bv.fnb@mail.com",  "Can Tho"},
                    {"Đặng Thị Mai",     "mai.dt.fnb@mail.com",   "Ho Chi Minh City"},
                    {"Ngô Văn Sơn",      "son.nv.fnb@mail.com",   "Hai Phong"},
                    {"Đinh Thị Lệ",     "le.dt.fnb@mail.com",    "Da Nang"},
                },
                new String[][]{
                    {"Reserve table for 4 Friday",          "Confirmed 7pm Friday. Outdoor or indoor?"},
                    {"Gluten-free menu options",            "Chef recommends grilled salmon & quinoa salad."},
                    {"Delivery order #DEL-4892 delayed",    "Driver is 15 minutes away."},
                    {"Birthday celebration arrangement",   "Cake & decoration available, 24h advance notice."},
                    {"Vegetarian tasting menu price",       "Vegetarian set menu: 450,000đ per person."},
                    {"Private dining room inquiry",         "Private room: 15 guests max, min spend 5M VND."},
                    {"Compliment — excellent beef tartare", "Thank you! Passing compliment to Chef Antoine."},
                },
                new String[][]{
                    {"Wrong order — vegan got meat",       "Customer received meat dish despite vegan order.", "Order Error"},
                    {"Steak served wrong doneness",        "Medium-well served instead of rare.",             "Quality"},
                    {"Allergy incident — nuts in dish",    "Customer reported almonds in dish, allergy risk.", "Safety"},
                    {"45-min wait for main course",        "Long wait on a quiet Tuesday evening.",           "Service"},
                    {"Card charged twice for same order",  "Billing error — duplicate charge.",               "Billing"},
                },
                new String[][]{
                    {"Weekend Brunch Launch",           "New brunch menu every Saturday",       "ZALO_ZNS", ""},
                    {"Valentine's Day Set Menu",        "Special 2-course degustation",         "EMAIL",    ""},
                    {"Loyalty Card — 10th Visit Free",  "Stamp card for regular guests",        "EMAIL",    ""},
                },
                new String[]{"Menu & Allergies", "Reservations", "Delivery & Takeaway", "Events & Private Dining", "Feedback & Complaints"}
            );
        }

        static BizProfile automotive() {
            return new BizProfile("automotive", "Automotive Service", "Workshop Manager Dũng",
                new String[][]{
                    {"Nguyễn Văn Kỹ",   "ky.nv.auto@omnichannel.com",     "Service Advisor"},
                    {"Trần Thị Tư Vấn", "tuvan.tt.auto@omnichannel.com",  "Sales"},
                    {"Lê Văn Phụ Tùng", "phutung.lv.auto@omnichannel.com","Parts Specialist"},
                },
                new String[][]{
                    {"Phạm Văn Hùng",    "hung.pv.auto@mail.com",  "Ho Chi Minh City"},
                    {"Lê Thị Ngọc",      "ngoc.lt.auto@mail.com",  "Hanoi"},
                    {"Nguyễn Minh Châu", "chau.nm.auto@mail.com",  "Da Nang"},
                    {"Hoàng Văn Tài",    "tai.hv.auto@mail.com",   "Binh Duong"},
                    {"Trần Thị Kim",     "kim.tt.auto@mail.com",   "Ho Chi Minh City"},
                    {"Bùi Văn Đạt",     "dat.bv.auto@mail.com",   "Hanoi"},
                    {"Đặng Minh Long",  "long.dm.auto@mail.com",  "Ho Chi Minh City"},
                    {"Ngô Thị Hà",      "ha.nt.auto@mail.com",    "Can Tho"},
                    {"Đinh Văn Phát",   "phat.dv.auto@mail.com",  "Da Nang"},
                    {"Vũ Thị Oanh",     "oanh.vt.auto@mail.com",  "Hai Phong"},
                },
                new String[][]{
                    {"Book service — Toyota Vios",          "Booked Monday 8am. Bring registration card."},
                    {"Brake pad replacement estimate",      "Front + rear brake pads: 2.4M VND incl. labor."},
                    {"Warranty — engine mount vibration",   "Covered under 3-year warranty. Bring in Thursday."},
                    {"Oil grade for Mazda CX-5",           "Recommend 5W-30 fully synthetic, every 10,000km."},
                    {"Tire rotation & alignment price",     "4-wheel rotation + alignment: 800,000 VND."},
                    {"Car won't start — battery issue",     "Likely dead battery. Roadside check, 1h ETA."},
                    {"AC not cooling after service",        "Bring back in — we'll re-check coolant at no cost."},
                },
                new String[][]{
                    {"Same issue after repair",             "Steering noise returned 2 weeks after fix.",              "Repair Quality"},
                    {"Excessive repair charges",            "Quoted 3M, invoiced 4.5M without approval.",             "Billing"},
                    {"Parts delay — 3-week wait",           "Imported part delayed at customs.",                       "Parts"},
                    {"Vehicle recall — brake actuator",     "Manufacturer recall notice for 2022 model year.",         "Recall"},
                    {"Scratch found after service",         "Rear bumper scratch noticed after oil change pickup.",    "Damage"},
                },
                new String[][]{
                    {"Free 30-Point Safety Check",      "Complimentary inspection this month",  "ZALO_ZNS", ""},
                    {"Year-End Service Package",        "Oil + filter + rotation bundle deal",  "EMAIL",    ""},
                    {"Fleet Maintenance Contract",      "Annual contract for business fleets",  "EMAIL",    ""},
                },
                new String[]{"Service Booking", "Repairs & Warranty", "Parts & Accessories", "Tires & Wheels", "Billing & Estimates"}
            );
        }

        static BizProfile insurance() {
            return new BizProfile("insurance", "Insurance & Risk", "Claims Director Lan",
                new String[][]{
                    {"Nguyễn Thị Bồi Thường", "claim.nt.ins@omnichannel.com",  "Claims"},
                    {"Trần Văn Bảo Hiểm",     "bh.tv.ins@omnichannel.com",     "Underwriting"},
                    {"Lê Thị Tư Vấn",         "tuvan.lt.ins@omnichannel.com",  "Advisory"},
                },
                new String[][]{
                    {"Công Ty TNHH Alpha",  "alpha.ins@mail.com",  "Ho Chi Minh City"},
                    {"Hộ Gia Đình Nguyễn",  "hgd1.ins@mail.com",   "Hanoi"},
                    {"Phạm Thị Hương",      "huong.pt.ins@mail.com","Da Nang"},
                    {"Tập Đoàn Beta Corp",  "beta.ins@mail.com",   "Ho Chi Minh City"},
                    {"Lê Văn Tuấn",         "tuan.lv.ins@mail.com","Binh Duong"},
                    {"Hoàng Thị Ngọc",      "ngoc.ht.ins@mail.com","Hanoi"},
                    {"SME Gamma Ltd.",       "gamma.ins@mail.com",  "Ho Chi Minh City"},
                    {"Trần Văn Bình",       "binh.tv.ins@mail.com","Can Tho"},
                    {"Công Ty Delta",        "delta.ins@mail.com",  "Da Nang"},
                    {"Vũ Thị Liên",         "lien.vt.ins@mail.com","Hai Phong"},
                },
                new String[][]{
                    {"Submit auto claim #ACL-221",        "Claim received. Assessor appointment in 48h."},
                    {"Premium renewal quote 2025",        "Health policy renewal: 12.5M VND, same coverage."},
                    {"Flood damage coverage question",    "Standard policy covers structural, not contents."},
                    {"Cancel travel insurance policy",    "Cancelled. Refund of 850,000 VND within 7 days."},
                    {"Laptop theft covered?",             "Personal theft covered up to 20M VND under rider."},
                    {"Hospital pre-authorization",        "Pre-auth #PA-7821 approved for Da Nang General."},
                    {"Increase life insurance coverage",  "Medical re-screening required to increase sum assured."},
                },
                new String[][]{
                    {"Claim denied — exclusion clause",    "Customer disputes pre-existing condition exclusion.", "Claim"},
                    {"Claim payout delay — 45 days",       "Claim #CLM-5512 past SLA, payment pending.",         "Claim"},
                    {"Incorrect premium — wrong CC rating","Auto policy shows wrong vehicle CC.",                 "Billing"},
                    {"Policy lapsed — missed reminder",    "Customer unaware due to SMS failure.",                "Policy"},
                    {"Property damage undervalued",        "Assessor valued damage at 30% of actual cost.",      "Claim"},
                },
                new String[][]{
                    {"Open Enrollment — Health Plan",   "Annual health plan enrollment open",   "EMAIL",    ""},
                    {"Auto Insurance Renewal",          "Renew before expiry, get 5% off",      "ZALO_ZNS", ""},
                    {"Life Insurance Awareness Month",  "Protect your family's future",          "EMAIL",    ""},
                },
                new String[]{"Claims Process", "Policy Management", "Coverage & Benefits", "Premiums & Billing", "Renewals"}
            );
        }

        static BizProfile pharma() {
            return new BizProfile("pharma", "Pharmaceutical / Drug Store", "Pharmacist Director Linh",
                new String[][]{
                    {"Nguyễn Thị Dược",  "duoc1.nt.ph@omnichannel.com",  "Pharmacy"},
                    {"Trần Văn Tư Vấn",  "tuvan.tv.ph@omnichannel.com",  "Advisory"},
                    {"Lê Thị Bán Lẻ",    "banle.lt.ph@omnichannel.com",  "Retail"},
                    {"Phạm Văn Kho",     "kho.pv.ph@omnichannel.com",    "Warehouse"},
                    {"Hoàng Thị OTC",    "otc.ht.ph@omnichannel.com",    "OTC Counter"},
                },
                new String[][]{
                    {"Phòng Khám Alpha",     "alpha.ph@mail.com",   "Ho Chi Minh City"},
                    {"Bệnh Nhân Nguyễn",     "bn1.ng.ph@mail.com",  "Hanoi"},
                    {"Nhà Thuốc Beta",       "beta.ph@mail.com",    "Da Nang"},
                    {"Khách Lẻ Trần",        "le1.tt.ph@mail.com",  "Binh Duong"},
                    {"Bệnh Viện Gamma",      "gamma.ph@mail.com",   "Ho Chi Minh City"},
                    {"Phụ Huynh Lê",         "ph1.lv.ph@mail.com",  "Can Tho"},
                    {"Khách Sỉ Delta",       "si1.ph@mail.com",     "Hanoi"},
                    {"Bệnh Nhân Hoàng",      "bn2.hv.ph@mail.com",  "Da Nang"},
                    {"Khách Lẻ Bùi",         "le2.bv.ph@mail.com",  "Ho Chi Minh City"},
                    {"Phòng Khám Omega",     "omega.ph@mail.com",   "Hai Phong"},
                    {"Bệnh Nhân Đặng",      "bn3.dv.ph@mail.com",  "Ho Chi Minh City"},
                    {"Nhà Thuốc Zeta",       "zeta.ph@mail.com",    "Hanoi"},
                },
                new String[][]{
                    {"Hỏi thuốc hạ sốt trẻ em",         "Paracetamol 250mg, liều theo cân nặng bé nhé."},
                    {"Tư vấn vitamin C liều cao",        "Khuyên dùng 500–1000mg/ngày, uống sau ăn."},
                    {"Thuốc huyết áp còn hàng không?",  "Amlodipine 5mg còn hàng, cần đơn thuốc."},
                    {"Thuốc kháng sinh cần đơn không?", "Kháng sinh bắt buộc cần đơn bác sĩ."},
                    {"Đặt sỉ Paracetamol 500mg x200",   "Đặt hàng xong, giao trong 2 ngày làm việc."},
                    {"Thuốc dị ứng mùa xuân",           "Loratadine 10mg uống 1 viên/ngày, sau ăn."},
                    {"Kiểm tra hạn sử dụng lô PH-2201", "Lô PH-2201 HSD 09/2026, còn an toàn."},
                },
                new String[][]{
                    {"Giao sai thuốc — nhầm hàm lượng",  "Giao Paracetamol 500mg thay vì 250mg.",   "Chất lượng"},
                    {"Thuốc hết hạn vẫn còn trên kệ",   "Phát hiện lô thuốc HSD 02/2026 trên quầy.","Kiểm soát"},
                    {"Khách mua không cần đơn thuốc RX", "Bán kháng sinh không có đơn bác sĩ.",    "Tuân thủ"},
                    {"Thiếu hàng — vaccine cúm",         "Hết vaccine cúm mùa, chưa có lịch nhập.", "Tồn kho"},
                    {"Phản ứng phụ sau mua thuốc",       "Khách báo phát ban sau uống Amox.",        "An toàn"},
                },
                new String[][]{
                    {"Chương Trình Thuốc Mùa Đông",   "Vitamin D & C giá ưu đãi",      "EMAIL",    ""},
                    {"Tư Vấn Sức Khỏe Miễn Phí",     "Đăng ký tư vấn online 30 phút", "ZALO_ZNS", ""},
                    {"Khách Sỉ — Chiết Khấu 15%",     "Ưu đãi đơn sỉ tháng 5",        "EMAIL",    ""},
                },
                new String[]{"Thuốc kê đơn (Rx)", "Thuốc OTC", "Thực phẩm chức năng", "Vaccine", "Thiết bị y tế"}
            );
        }

        static BizProfile restaurant() {
            return new BizProfile("restaurant", "Restaurant & Dining", "Head Chef Marco",
                new String[][]{
                    {"Linh Phục Vụ",    "phucvu.l.rst@omnichannel.com",  "Service"},
                    {"Minh Order",      "order.m.rst@omnichannel.com",   "Order Desk"},
                    {"An Thu Ngân",     "cashier.a.rst@omnichannel.com", "Cashier"},
                    {"Hoa Đặt Bàn",     "datban.h.rst@omnichannel.com",  "Reservations"},
                    {"Tuấn Bếp",        "bep.t.rst@omnichannel.com",     "Kitchen"},
                },
                new String[][]{
                    {"Nguyễn Minh Khoa",   "khoa.nm.rst@mail.com",  "Ho Chi Minh City"},
                    {"Trần Thị Phương",    "phuong.tt.rst@mail.com","Hanoi"},
                    {"Lê Văn Sơn",        "son.lv.rst@mail.com",    "Da Nang"},
                    {"Phạm Quỳnh Chi",    "chi.pq.rst@mail.com",    "Ho Chi Minh City"},
                    {"Hoàng Minh Đức",   "duc.hm.rst@mail.com",    "Binh Duong"},
                    {"Vũ Thị Hà",        "ha.vt.rst@mail.com",     "Hanoi"},
                    {"Bùi Văn Hùng",     "hung.bv.rst@mail.com",   "Ho Chi Minh City"},
                    {"Đặng Thị Lan",    "lan.dt.rst@mail.com",    "Can Tho"},
                    {"Ngô Văn Kiên",     "kien.nv.rst@mail.com",   "Ho Chi Minh City"},
                    {"Đinh Thị Nga",    "nga.dt.rst@mail.com",    "Da Nang"},
                    {"Phan Văn Toàn",    "toan.pv.rst@mail.com",   "Hai Phong"},
                    {"Mai Thị Xuân",     "xuan.mt.rst@mail.com",   "Hanoi"},
                },
                new String[][]{
                    {"Đặt bàn 6 người tối thứ 6",        "Xác nhận bàn 4 gần cửa sổ, 19h tối thứ 6."},
                    {"Hỏi món chay menu hôm nay",        "Hôm nay có cơm chay, bún chay và lẩu chay."},
                    {"Order giao về văn phòng",          "Đã nhận, shipper giao trong 25 phút."},
                    {"Phàn nàn món ăn nguội",            "Xin lỗi! Chúng tôi sẽ đổi món mới ngay."},
                    {"Yêu cầu thực đơn không gluten",    "Có thể tùy chỉnh — vui lòng thông báo khi đến."},
                    {"Combo sinh nhật cho 10 người",     "Set sinh nhật 550k/người, bao gồm bánh và nước."},
                    {"Hỏi về chỗ đậu xe",               "Có hầm xe 5 tầng, miễn phí 2 tiếng."},
                },
                new String[][]{
                    {"Món đến sai — order bò, nhận gà",  "Nhầm order do in hóa đơn sai.",              "Phục vụ"},
                    {"Chờ món 50 phút",                  "Khách chờ quá lâu trong giờ cao điểm.",       "Tốc độ"},
                    {"Tính tiền sai — charged 2 lần",   "Hệ thống POS tính đúp 1 món.",               "Thanh toán"},
                    {"Phòng VIP bẩn khi khách đến",     "Phòng chưa dọn trước khi khách book.",        "Vệ sinh"},
                    {"Dị ứng hải sản vào món không ghi","Món soup có tôm không ghi trên menu.",        "An toàn"},
                },
                new String[][]{
                    {"Set Trưa Văn Phòng",         "Cơm văn phòng 59k giao tận nơi",   "ZALO_ZNS", ""},
                    {"Weekend Buffet Launch",      "Buffet cuối tuần 299k/người",       "EMAIL",    ""},
                    {"Loyalty Stamp — 10 Meals",   "Tích 10 bữa, tặng 1 bữa miễn phí", "EMAIL",    ""},
                },
                new String[]{"Menu & Allergies", "Đặt bàn & Sự kiện", "Giao hàng & Takeaway", "Khiếu nại & Phản hồi", "Ưu đãi & Voucher"}
            );
        }

        static BizProfile spa() {
            return new BizProfile("spa", "Spa & Wellness", "Wellness Director Anh",
                new String[][]{
                    {"Nguyễn Thị Trị Liệu",  "trylieu.nt.spa@omnichannel.com", "Therapist"},
                    {"Trần Văn Lễ Tân",      "letan.tv.spa@omnichannel.com",   "Reception"},
                    {"Lê Thị Chăm Sóc",      "chamso.lt.spa@omnichannel.com",  "Skincare"},
                    {"Phạm Thị Body",        "body.pt.spa@omnichannel.com",    "Body Treatment"},
                },
                new String[][]{
                    {"Nguyễn Thị Hoa",     "hoa.nt.spa@mail.com",   "Ho Chi Minh City"},
                    {"Trần Văn Phúc",      "phuc.tv.spa@mail.com",  "Hanoi"},
                    {"Lê Thị Ngân",        "ngan.lt.spa@mail.com",  "Da Nang"},
                    {"Phạm Thị Thanh",     "thanh.pt.spa@mail.com", "Ho Chi Minh City"},
                    {"Hoàng Văn Bình",     "binh.hv.spa@mail.com",  "Binh Duong"},
                    {"Vũ Thị Linh",        "linh.vt.spa@mail.com",  "Hanoi"},
                    {"Bùi Văn Nam",        "nam.bv.spa@mail.com",   "Ho Chi Minh City"},
                    {"Đặng Thị Mai",      "mai.dt.spa@mail.com",   "Can Tho"},
                    {"Ngô Văn Long",       "long.nv.spa@mail.com",  "Da Nang"},
                    {"Đinh Thị Yến",      "yen.dt.spa@mail.com",   "Ho Chi Minh City"},
                    {"Phan Văn Tùng",      "tung.pv.spa@mail.com",  "Hai Phong"},
                    {"Mai Thị Kim",        "kim.mt.spa@mail.com",   "Hanoi"},
                },
                new String[][]{
                    {"Đặt lịch massage thư giãn 90 phút", "Xác nhận 10h thứ Bảy, therapist Nguyễn."},
                    {"Hỏi gói facial trị mụn",            "Gói trị mụn 6 buổi: 3.200.000đ, kết quả sau 3 tuần."},
                    {"Liệu trình body wrap cho cặp đôi",  "Gói đôi 2 tiếng: 2.800.000đ/cặp."},
                    {"Dời lịch hẹn từ 14h sang 16h",      "Đã cập nhật lịch, vui lòng đến đúng giờ nhé."},
                    {"Hỏi hiệu quả detox foot soak",      "Soak giải độc cải thiện tuần hoàn, đề xuất 4 buổi."},
                    {"Yêu cầu therapist nữ",              "Đã ghi chú, sẽ bố trí therapist nữ cho bạn."},
                    {"Mua thẻ prepaid 5 triệu",           "Thẻ 5 triệu tặng thêm 500k dịch vụ, kích hoạt ngay."},
                },
                new String[][]{
                    {"Phản ứng da sau facial",        "Da đỏ và nổi mẩn sau khi làm liệu trình.",    "Chất lượng"},
                    {"Nhân viên đến trễ 30 phút",    "Therapist đến trễ, khách phải chờ.",           "Phục vụ"},
                    {"Phòng không đủ ấm",             "Nhiệt độ phòng thấp trong liệu trình body.",   "Tiện nghi"},
                    {"Thẻ prepaid bị mất",           "Khách mất thẻ, cần kiểm tra số dư.",          "Tài khoản"},
                    {"Liệu trình không đúng yêu cầu","Yêu cầu deep tissue nhưng nhận Swedish.",      "Dịch vụ"},
                },
                new String[][]{
                    {"Gói Cặp Đôi Valentine",       "Liệu trình 2 người giảm 30%",      "ZALO_ZNS", ""},
                    {"Thành Viên Vip — Giảm 20%",   "Ưu đãi thẻ VIP trọn năm",          "EMAIL",    ""},
                    {"Detox Weekend Package",        "Gói detox cuối tuần full day",      "EMAIL",    ""},
                },
                new String[]{"Đặt lịch & Nhân viên", "Skincare & Facial", "Body Treatment", "Thẻ & Thanh toán", "Liệu trình & Tư vấn"}
            );
        }

        static BizProfile nail() {
            return new BizProfile("nail", "Nail Salon & Beauty", "Nail Artist Manager Trang",
                new String[][]{
                    {"Trần Thị Nail 1",   "nail1.tt.nl@omnichannel.com",  "Nail Tech"},
                    {"Lê Thị Nail 2",     "nail2.lt.nl@omnichannel.com",  "Nail Tech"},
                    {"Nguyễn Thị Lễ Tân", "letan.nt.nl@omnichannel.com", "Reception"},
                    {"Phạm Thị Wax",      "wax.pt.nl@omnichannel.com",   "Wax & Lash"},
                },
                new String[][]{
                    {"Hoàng Thị An",    "an.ht.nl@mail.com",   "Ho Chi Minh City"},
                    {"Trần Thị Bích",   "bich.tt.nl@mail.com", "Hanoi"},
                    {"Lê Thị Châu",     "chau.lt.nl@mail.com", "Da Nang"},
                    {"Nguyễn Thị Dung", "dung.nt.nl@mail.com", "Ho Chi Minh City"},
                    {"Phạm Thị Em",     "em.pt.nl@mail.com",   "Binh Duong"},
                    {"Vũ Thị Giang",    "giang.vt.nl@mail.com","Hanoi"},
                    {"Bùi Thị Hương",   "huong.bt.nl@mail.com","Ho Chi Minh City"},
                    {"Đinh Thị Khanh", "khanh.dt.nl@mail.com","Can Tho"},
                    {"Đặng Thị Lan",   "lan.dl.nl@mail.com",  "Da Nang"},
                    {"Ngô Thị Mai",     "mai.nt.nl@mail.com",  "Ho Chi Minh City"},
                    {"Phan Thị Ngọc",   "ngoc.pt.nl@mail.com", "Hai Phong"},
                    {"Mai Thị Oanh",    "oanh.mt.nl@mail.com", "Hanoi"},
                },
                new String[][]{
                    {"Đặt lịch gel pedicure thứ 7",      "Xác nhận 9h30 thứ 7, nail tech Lê Thị."},
                    {"Hỏi giá nail acrylic full set",    "Acrylic full set 350k, gel 300k, shellac 250k."},
                    {"Dời lịch waxing từ sáng sang chiều","Đã đổi lịch, 15h chiều nay nhé bạn."},
                    {"Hỏi giữ được bao lâu",             "Gel giữ 2–3 tuần, acrylic 3–4 tuần."},
                    {"Yêu cầu nail art theo hình mẫu",   "Cần nhân viên nail art chuyên — thêm 150k."},
                    {"Đặt nhóm 5 người trước đám cưới",  "Nhóm cô dâu: đặt trước 2 tuần để bố trí đủ nhân viên."},
                    {"Hỏi có làm nail cho bé không?",   "Có nail nhẹ cho bé 10 tuổi+, không acrylic."},
                },
                new String[][]{
                    {"Gel bị bong sau 3 ngày",           "Gel bong sớm do chất liệu kém.",             "Chất lượng"},
                    {"Làm đau ngón tay",                 "Nail tech giũa quá sâu vào da thịt.",        "Kỹ thuật"},
                    {"Tính tiền sai mẫu dịch vụ",       "Báo giá 300k nhưng tính 450k.",              "Thanh toán"},
                    {"Chờ 1 tiếng chưa được làm",        "Đông khách, không có lịch phù hợp.",         "Lịch hẹn"},
                    {"Màu không giống mẫu",              "Màu sơn thực tế khác với catalog.",          "Dịch vụ"},
                },
                new String[][]{
                    {"Tháng Sinh Nhật Giảm 20%",        "Sinh nhật tháng này, giảm toàn dịch vụ",  "ZALO_ZNS", ""},
                    {"Giới Thiệu Bạn — Tặng 100k",      "Giới thiệu 1 bạn, cả 2 nhận 100k",       "EMAIL",    ""},
                    {"Nail Summer Collection 2025",     "BST nail hè, màu mới, giá tốt",           "ZALO_ZNS", ""},
                },
                new String[]{"Bảng Giá & Dịch Vụ", "Lịch Hẹn", "Nail Art & Thiết Kế", "Wax & Lash", "Thẻ & Ưu Đãi"}
            );
        }

        static BizProfile airbnb() {
            return new BizProfile("airbnb", "Short-term Rental / Airbnb", "Property Host Manager David",
                new String[][]{
                    {"Nguyễn Văn Host",   "host.nv.ab@omnichannel.com",    "Host Support"},
                    {"Trần Thị Check-in", "checkin.tt.ab@omnichannel.com", "Check-in"},
                    {"Lê Văn Kỹ Thuật",   "kyth.lv.ab@omnichannel.com",    "Maintenance"},
                    {"Phạm Thị Dọn",     "don.pt.ab@omnichannel.com",     "Housekeeping"},
                },
                new String[][]{
                    {"Alex Johnson",      "alex.j.ab@mail.com",    "New York"},
                    {"Emma Williams",     "emma.w.ab@mail.com",    "London"},
                    {"Nguyễn Văn Du",     "du.nv.ab@mail.com",     "Ho Chi Minh City"},
                    {"Trần Thị Lữ",      "lu.tt.ab@mail.com",     "Hanoi"},
                    {"James Brown",       "james.b.ab@mail.com",   "Sydney"},
                    {"Sophie Müller",     "sophie.m.ab@mail.com",  "Berlin"},
                    {"Lê Văn Viễn",      "vien.lv.ab@mail.com",   "Da Nang"},
                    {"Phạm Thị Dung",    "dung.pt.ab@mail.com",   "Ho Chi Minh City"},
                    {"Carlos Ruiz",       "carlos.r.ab@mail.com",  "Madrid"},
                    {"Yuki Tanaka",       "yuki.t.ab@mail.com",    "Tokyo"},
                    {"Hoàng Văn Xứ",     "xu.hv.ab@mail.com",     "Hoi An"},
                    {"Maria Costa",      "maria.c.ab@mail.com",   "Lisbon"},
                },
                new String[][]{
                    {"Early check-in request — 10am",     "Early check-in available, extra 200k fee."},
                    {"Wi-Fi password not working",        "New password: GuestHome@2025, try now."},
                    {"Lost key — outside locked",         "Digital code reset sent to your phone."},
                    {"Request extra towels & pillows",    "Housekeeping will bring within 30 minutes."},
                    {"Nearby restaurant recommendations", "Top 5 local spots sent to your WhatsApp."},
                    {"AC making noise at night",          "Technician scheduled for 9am tomorrow."},
                    {"Late check-out until 2pm",         "Confirmed 2pm checkout, no extra charge."},
                },
                new String[][]{
                    {"Listing photos don't match",         "Apt looks smaller than photos shown.",         "Listing"},
                    {"AC broken on arrival",               "AC unit not working, arriving in summer.",     "Maintenance"},
                    {"Surprise extra charges",             "Cleaning fee not disclosed before booking.",   "Billing"},
                    {"Noisy neighbors — can't sleep",      "Loud music from neighboring unit at 2am.",     "Noise"},
                    {"No hot water for 2 days",            "Boiler issue reported, still unresolved.",     "Maintenance"},
                },
                new String[][]{
                    {"Weekend Staycation Special",        "Book 2 nights, get 15% off",           "EMAIL",    ""},
                    {"Long-stay Discount — 1 Month",      "Monthly rate with 20% discount",        "ZALO_ZNS", ""},
                    {"New Listing — Da Nang Beachfront",  "New property near An Bang Beach",        "EMAIL",    ""},
                },
                new String[]{"Check-in & Check-out", "Listing & Amenities", "Maintenance & Issues", "Billing & Refunds", "Local Tips & Recommendations"}
            );
        }

        static BizProfile fashion() {
            return new BizProfile("fashion", "Fashion & Apparel", "Brand Director Sophia",
                new String[][]{
                    {"Nguyễn Thị Style",   "style.nt.fs@omnichannel.com",   "Styling"},
                    {"Trần Văn Online",    "online.tv.fs@omnichannel.com",  "E-Commerce"},
                    {"Lê Thị Cửa Hàng",   "store.lt.fs@omnichannel.com",   "In-store"},
                    {"Phạm Văn Kho",       "kho.pv.fs@omnichannel.com",     "Warehouse"},
                    {"Hoàng Thị CSKH",     "cskh.ht.fs@omnichannel.com",    "Customer Care"},
                },
                new String[][]{
                    {"Nguyễn Thị Thời Trang", "fashion1.nt.fs@mail.com",  "Ho Chi Minh City"},
                    {"Trần Văn Trendy",       "trendy.tv.fs@mail.com",    "Hanoi"},
                    {"Lê Thị Style",          "style.lt.fs@mail.com",     "Da Nang"},
                    {"Phạm Thị Mode",         "mode.pt.fs@mail.com",      "Ho Chi Minh City"},
                    {"Hoàng Văn Chic",        "chic.hv.fs@mail.com",      "Binh Duong"},
                    {"Vũ Thị Glam",           "glam.vt.fs@mail.com",      "Hanoi"},
                    {"Bùi Văn Casual",        "casual.bv.fs@mail.com",    "Ho Chi Minh City"},
                    {"Đặng Thị Haute",       "haute.dt.fs@mail.com",     "Can Tho"},
                    {"Ngô Văn Denim",         "denim.nv.fs@mail.com",     "Da Nang"},
                    {"Đinh Thị Luxury",      "luxury.dt.fs@mail.com",    "Ho Chi Minh City"},
                    {"Phan Văn Street",       "street.pv.fs@mail.com",    "Hai Phong"},
                    {"Mai Thị Boho",          "boho.mt.fs@mail.com",      "Hanoi"},
                },
                new String[][]{
                    {"Hỏi size đầm Boho M hay L",        "Dựa vào số đo: M cho 58–62kg chiều cao 160cm."},
                    {"Đơn chưa giao sau 5 ngày",         "Đơn đang ở kho HN, giao muộn do lễ."},
                    {"Muốn đổi áo size S lấy M",         "Đổi miễn phí trong 30 ngày kèm tag."},
                    {"Hỏi chất liệu áo linen form rộng", "100% linen tự nhiên, thoáng khí, giặt máy được."},
                    {"Mã giảm giá SUMMER25 không dùng", "Mã áp dụng đơn từ 500k, check giỏ hàng nhé."},
                    {"Yêu cầu tư vấn outfit công sở",    "Combo blazer + quần culottes — link bên dưới."},
                    {"Hỏi hàng limited edition có sẵn", "Limited collection chỉ còn size M & XL."},
                },
                new String[][]{
                    {"Nhận hàng bị lỗi — đường may hở", "Áo nhận được bị hở đường may ở vai.",       "Chất lượng"},
                    {"Màu hàng thực tế khác web",        "Màu xanh cobalt thực tế là navy.",          "Sản phẩm"},
                    {"Hoàn tiền chưa về sau 10 ngày",    "Khách đã gửi lại hàng 10 ngày không thấy refund.", "Tài chính"},
                    {"Giao nhầm sản phẩm",               "Order váy đỏ nhưng nhận váy đen.",         "Giao hàng"},
                    {"Tag bị cắt khi nhận hàng",         "Hàng không thể đổi vì tag đã bị cắt.",     "Chính sách"},
                },
                new String[][]{
                    {"Flash Sale Cuối Mùa Hè",           "Giảm đến 50% tất cả đồ hè",             "ZALO_ZNS", ""},
                    {"Lookbook Thu Đông 2025",            "BST mới, phong cách Châu Âu hiện đại",  "EMAIL",    ""},
                    {"Member Day — Giảm 30%",             "Ngày mua sắm dành riêng cho thành viên","EMAIL",    ""},
                },
                new String[]{"Size Guide & Styling", "Đổi trả & Hoàn tiền", "Giao hàng & Vận chuyển", "Sản phẩm & Chất liệu", "Khuyến mãi & Voucher"}
            );
        }
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    private CustomerStage randomStage() {
        CustomerStage[] stages = CustomerStage.values();
        return stages[(int)(Math.random() * stages.length)];
    }

    private MemberRank randomRank() {
        MemberRank[] ranks = MemberRank.values();
        return ranks[(int)(Math.random() * ranks.length)];
    }

    private ConversationStatus randomStatus() {
        ConversationStatus[] statuses = {
            ConversationStatus.OPEN, ConversationStatus.IN_PROGRESS,
            ConversationStatus.PENDING, ConversationStatus.RESOLVED
        };
        return statuses[(int)(Math.random() * statuses.length)];
    }

    private String currentUserEmail() {
        try {
            return SecurityContextHolder.getContext().getAuthentication().getName();
        } catch (Exception e) {
            return "system";
        }
    }

    private String toJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            return "[]";
        }
    }

    private List<DataBackupDto.DomainSnapshot> parseSnapshots(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    private DataBackupDto toDto(DataBackupRecord r, List<DataBackupDto.DomainSnapshot> snapshots) {
        return DataBackupDto.builder()
                .id(r.getId())
                .createdAt(r.getCreatedAt())
                .deletedAt(r.getDeletedAt())
                .revertedAt(r.getRevertedAt())
                .createdByEmail(r.getCreatedByEmail())
                .description(r.getDescription())
                .status(r.getStatus())
                .flag(r.getFlag())
                .comment(r.getComment())
                .revertCount(r.getRevertCount())
                .domains(snapshots)
                .totalDeleted(snapshots.stream().mapToLong(DataBackupDto.DomainSnapshot::getCount).sum())
                .build();
    }
}
