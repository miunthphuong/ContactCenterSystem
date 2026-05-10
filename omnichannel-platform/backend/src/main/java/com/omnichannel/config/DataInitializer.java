package com.omnichannel.config;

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
import com.omnichannel.domain.ticket.entity.*;
import com.omnichannel.domain.ticket.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final ChannelRepository channelRepository;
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
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.count() > 1) {
            log.info("Data already initialized, skipping.");
            return;
        }
        log.info("Initializing demo data...");

        List<User> agents   = seedUsers();
        List<Channel> channels   = seedChannels();
        List<Customer> customers = seedCustomers();
        seedConversations(channels, customers, agents);
        seedTickets(channels, customers, agents);
        seedCampaigns(agents);
        seedKnowledge();
        seedSurveys(customers, agents);
        seedLoyalty(customers);
        seedVouchers(customers);

        log.info("Demo data initialization complete.");
    }

    // ── Users ─────────────────────────────────────────────────────────────────

    private List<User> seedUsers() {
        List<User> users = new ArrayList<>();

        User admin = userRepository.findByEmailAndDeletedFalse("admin@omnichannel.com").orElseGet(() ->
                userRepository.save(User.builder()
                        .fullName("Admin User").email("admin@omnichannel.com")
                        .password(passwordEncoder.encode("Admin@123"))
                .role(Role.SYSTEM_ADMIN).status(UserStatus.ACTIVE).department("Management")
                        .build()));
        users.add(admin);

        String[][] agentData = {
                {"Nguyễn Thị Lan",    "lan.nguyen@omnichannel.com",   "Sales"},
                {"Trần Văn Minh",     "minh.tran@omnichannel.com",    "Support"},
                {"Lê Thị Hoa",        "hoa.le@omnichannel.com",       "Support"},
                {"Phạm Văn Tuấn",     "tuan.pham@omnichannel.com",    "Technical"},
        };

        for (String[] d : agentData) {
            User u = userRepository.findByEmailAndDeletedFalse(d[1])
                    .orElseGet(() -> userRepository.save(User.builder()
                            .fullName(d[0]).email(d[1])
                            .password(passwordEncoder.encode("Agent@123"))
                            .role(Role.AGENT).status(UserStatus.ACTIVE).department(d[2])
                            .build()));
            users.add(u);
        }

        User supervisor = userRepository.findByEmailAndDeletedFalse("supervisor@omnichannel.com")
                .orElseGet(() -> userRepository.save(User.builder()
                        .fullName("Nguyễn Văn Supervisor").email("supervisor@omnichannel.com")
                        .password(passwordEncoder.encode("Super@123"))
                .role(Role.AGENT_MANAGER).status(UserStatus.ACTIVE).department("Support")
                        .build()));
        users.add(supervisor);

        log.info("Seeded {} users", users.size());
        return users;
    }

    // ── Channels ──────────────────────────────────────────────────────────────

    private List<Channel> seedChannels() {
        if (channelRepository.count() > 0) return channelRepository.findAll();

        Object[][] data = {
                {"Facebook Messenger - Fanpage Chính", ChannelType.FACEBOOK_MESSENGER, "123456789012345",  "demo-fb-token"},
                {"WhatsApp Business",                  ChannelType.WHATSAPP,           "84901234567",       "demo-wa-token"},
                {"Zalo OA - Hỗ trợ",                  ChannelType.ZALO_OA,            "zalo-app-id-001",   "demo-zalo-token"},
                {"Instagram Business",                 ChannelType.INSTAGRAM,          "ig-page-id-001",    "demo-ig-token"},
                {"Email Support",                      ChannelType.EMAIL,              "support@co.com",    null},
                {"Web Chat",                           ChannelType.WEBCHAT,            null,                null},
                {"Telegram Bot",                       ChannelType.TELEGRAM,           "@company_bot",      "demo-tg-token"},
                {"SMS Gateway",                        ChannelType.SMS,                "+84-1800-xxxx",     null},
                {"Shopee Chat",                        ChannelType.SHOPEE,             "shopee-shop-001",   "demo-shopee-token"},
                {"Lazada Chat",                        ChannelType.LAZADA,             "lazada-shop-001",   "demo-lazada-token"},
        };

        List<Channel> channels = new ArrayList<>();
        for (Object[] d : data) {
            channels.add(channelRepository.save(Channel.builder()
                    .name((String) d[0]).type((ChannelType) d[1])
                    .pageId((String) d[2]).accessToken((String) d[3])
                    .active(true).build()));
        }
        log.info("Seeded {} channels", channels.size());
        return channels;
    }

    // ── Customers ─────────────────────────────────────────────────────────────

    private List<Customer> seedCustomers() {
        if (customerRepository.count() > 0) return customerRepository.findAll();

        Object[][] data = {
                {"Nguyễn Thị Mai",  "0901234501","mai.nguyen@email.com", Gender.FEMALE, CustomerStage.LOYAL,     MemberRank.GOLD,     "CUST_FB_001", 3200L},
                {"Trần Văn Hùng",   "0901234502","hung.tran@email.com",  Gender.MALE,   CustomerStage.VIP,       MemberRank.PLATINUM, "WA_USER_001", 22000L},
                {"Lê Thị Bích",     "0901234503","bich.le@email.com",    Gender.FEMALE, CustomerStage.ACTIVE,    MemberRank.SILVER,   "ZALO_001",    1500L},
                {"Phạm Văn Long",   "0901234504","long.pham@email.com",  Gender.MALE,   CustomerStage.NEW,       MemberRank.NONE,     "IG_USER_001", 0L},
                {"Hoàng Thị Lan",   "0901234505","lan.hoang@email.com",  Gender.FEMALE, CustomerStage.POTENTIAL, MemberRank.BRONZE,   "EMAIL_001",   300L},
                {"Vũ Văn Nam",      "0901234506","nam.vu@email.com",     Gender.MALE,   CustomerStage.ACTIVE,    MemberRank.SILVER,   "WEB_001",     1800L},
                {"Đặng Thị Thu",    "0901234507","thu.dang@email.com",   Gender.FEMALE, CustomerStage.LOYAL,     MemberRank.GOLD,     "TG_001",      7500L},
                {"Bùi Văn Thắng",   "0901234508","thang.bui@email.com", Gender.MALE,   CustomerStage.ACTIVE,    MemberRank.BRONZE,   "SMS_001",     600L},
                {"Ngô Thị Hương",   "0901234509","huong.ngo@email.com",  Gender.FEMALE, CustomerStage.VIP,       MemberRank.DIAMOND,  "SHOPEE_001",  28000L},
                {"Đinh Văn Khoa",   "0901234510","khoa.dinh@email.com", Gender.MALE,   CustomerStage.NEW,       MemberRank.NONE,     "LAZADA_001",  0L},
                {"Phan Thị Linh",   "0901234511","linh.phan@email.com",  Gender.FEMALE, CustomerStage.ACTIVE,    MemberRank.SILVER,   "FB_002",      2200L},
                {"Mai Văn Đức",     "0901234512","duc.mai@email.com",   Gender.MALE,   CustomerStage.POTENTIAL, MemberRank.BRONZE,   "WA_002",      450L},
                {"Trương Thị Nga",  "0901234513","nga.truong@email.com", Gender.FEMALE, CustomerStage.CHURNED,   MemberRank.NONE,     "ZALO_002",    0L},
                {"Lý Văn Phong",    "0901234514","phong.ly@email.com",  Gender.MALE,   CustomerStage.ACTIVE,    MemberRank.GOLD,     "IG_002",      5800L},
                {"Đỗ Thị Trang",    "0901234515","trang.do@email.com",  Gender.FEMALE, CustomerStage.LOYAL,     MemberRank.PLATINUM, "EMAIL_002",   21000L},
        };

        List<Customer> customers = new ArrayList<>();
        for (Object[] d : data) {
            customers.add(customerRepository.save(Customer.builder()
                    .fullName((String) d[0]).phone((String) d[1]).email((String) d[2])
                    .gender((Gender) d[3]).stage((CustomerStage) d[4]).memberRank((MemberRank) d[5])
                    .externalId((String) d[6]).totalPoints((Long) d[7])
                    .city("Hồ Chí Minh").country("VN")
                    .lifetimeValue(new BigDecimal((long)(Math.random() * 50_000_000 + 1_000_000)))
                    .build()));
        }
        log.info("Seeded {} customers", customers.size());
        return customers;
    }

    // ── Conversations & Messages ──────────────────────────────────────────────

    private void seedConversations(List<Channel> channels, List<Customer> customers, List<User> agents) {
        if (conversationRepository.count() > 0) return;

        record ConvSeed(int chIdx, int cuIdx, int agIdx, ConversationStatus status,
                        String subject, String[] msgs) {}

        ConvSeed[] seeds = {
            new ConvSeed(0, 0, 1, ConversationStatus.IN_PROGRESS,
                "Hỏi về sản phẩm áo sơ mi",
                new String[]{"Xin chào, tôi muốn hỏi về áo sơ mi size L?",
                             "Chào bạn! Hiện shop còn hàng size L màu trắng và xanh.",
                             "Giá bao nhiêu vậy ạ?",
                             "Áo sơ mi size L giá 350.000đ, đang có KM 20% nếu mua 2 cái."}),
            new ConvSeed(1, 1, 2, ConversationStatus.OPEN,
                "Tư vấn mua laptop",
                new String[]{"Hi, I need help choosing a laptop for programming.",
                             "Sure! What's your budget range?",
                             "Around 20-25 million VND.",
                             "I'd recommend MacBook Air M2 or Lenovo ThinkPad X1 Carbon."}),
            new ConvSeed(2, 2, 1, ConversationStatus.RESOLVED,
                "Khiếu nại giao hàng chậm",
                new String[]{"Đơn hàng #2024001 đặt 3 ngày rồi mà chưa nhận được.",
                             "Xin lỗi vì sự bất tiện. Tôi sẽ kiểm tra ngay.",
                             "Đơn đã giao cho đơn vị vận chuyển, dự kiến nhận hôm nay."}),
            new ConvSeed(3, 3, 3, ConversationStatus.ASSIGNED,
                "Instagram: Hỏi về deal sale",
                new String[]{"Bạn ơi, hôm nay có sale không?",
                             "Hi bạn! Hôm nay sale 30% toàn bộ thời trang nha."}),
            new ConvSeed(4, 4, 2, ConversationStatus.PENDING,
                "Email: Yêu cầu đổi hàng",
                new String[]{"Tôi muốn đổi sản phẩm bị lỗi.",
                             "Bạn có thể cho biết mã đơn hàng không?",
                             "Mã đơn ORD-20240125-001.",
                             "Cảm ơn! Chúng tôi xử lý đổi hàng trong 24h."}),
            new ConvSeed(5, 5, 1, ConversationStatus.OPEN,
                "WebChat: Hỗ trợ đặt hàng",
                new String[]{"Tôi không biết cách đặt hàng trên web.",
                             "Vào giỏ hàng → Checkout → Điền thông tin → Thanh toán nhé."}),
            new ConvSeed(6, 6, 4, ConversationStatus.IN_PROGRESS,
                "Telegram: Báo lỗi app",
                new String[]{"App bị crash khi mở trang sản phẩm.",
                             "Bạn đang dùng phiên bản app nào?",
                             "Version 2.1.3",
                             "Đây là lỗi đã biết, team dev đang fix. Dự kiến có bản vá hôm nay."}),
            new ConvSeed(7, 7, 2, ConversationStatus.RESOLVED,
                "SMS: Xác nhận đơn hàng",
                new String[]{"Đơn hàng của tôi đã xác nhận chưa?",
                             "Đơn #SMS-001 đã xác nhận và đang chuẩn bị giao."}),
            new ConvSeed(8, 8, 3, ConversationStatus.OPEN,
                "Shopee: Hỏi về chính sách đổi trả",
                new String[]{"Shop đổi trả trong bao nhiêu ngày?",
                             "Shop hỗ trợ đổi trả trong 7 ngày kể từ ngày nhận hàng nhé."}),
            new ConvSeed(9, 9, 1, ConversationStatus.ASSIGNED,
                "Lazada: Giảm giá thêm không?",
                new String[]{"Sản phẩm này còn giảm thêm không ạ?",
                             "Hiện sản phẩm đã giảm 15% rồi bạn ơi.",
                             "Vậy có freeship không?",
                             "Đơn trên 150k được freeship bạn nhé!"}),
            new ConvSeed(0, 10, 2, ConversationStatus.OPEN,
                "Facebook: Hỏi giờ mở cửa",
                new String[]{"Shop mở cửa mấy giờ?",
                             "Shop mở 8:00 - 22:00 mỗi ngày bạn nhé!"}),
            new ConvSeed(1, 11, 3, ConversationStatus.IN_PROGRESS,
                "WhatsApp: Theo dõi đơn hàng",
                new String[]{"Đơn hàng WA-20240110 của tôi đến đâu rồi?",
                             "Order đang trên đường giao, dự kiến 14:00 hôm nay."}),
        };

        for (ConvSeed s : seeds) {
            Channel ch  = channels.get(s.chIdx() % channels.size());
            Customer cu = customers.get(s.cuIdx() % customers.size());
            User agent  = agents.get(s.agIdx() % agents.size());

            Conversation conv = conversationRepository.save(Conversation.builder()
                    .customer(cu).channel(ch)
                    .assignedAgent(s.status() != ConversationStatus.OPEN ? agent : null)
                    .status(s.status()).priority("MEDIUM").subject(s.subject())
                    .lastMessageContent(s.msgs()[s.msgs().length - 1])
                    .lastMessageAt(LocalDateTime.now().minusMinutes((long) (Math.random() * 120)))
                    .unreadCount(s.status() == ConversationStatus.OPEN ? 1 : 0)
                    .build());

            for (int i = 0; i < s.msgs().length; i++) {
                boolean isAgent = i % 2 == 1;
                messageRepository.save(Message.builder()
                        .conversation(conv)
                        .senderType(isAgent ? SenderType.AGENT : SenderType.CUSTOMER)
                        .senderId(isAgent ? agent.getId() : cu.getId())
                        .senderName(isAgent ? agent.getFullName() : cu.getFullName())
                        .messageType(MessageType.TEXT).content(s.msgs()[i]).isRead(true)
                        .build());
            }
        }
        log.info("Seeded {} conversations", seeds.length);
    }

    // ── Tickets ───────────────────────────────────────────────────────────────

    private void seedTickets(List<Channel> channels, List<Customer> customers, List<User> agents) {
        if (ticketRepository.count() > 0) return;

        record TktSeed(String num, int cuIdx, int agIdx, TicketStatus status, TicketPriority priority,
                       String title, String desc, String category) {}

        TktSeed[] seeds = {
            new TktSeed("TKT-2024-0001", 0, 1, TicketStatus.IN_PROGRESS, TicketPriority.HIGH,
                "Không nhận được hàng sau 5 ngày",
                "Khách hàng đặt hàng ngày 20/01 nhưng vẫn chưa nhận được. Cần liên hệ đơn vị vận chuyển.",
                "Giao hàng"),
            new TktSeed("TKT-2024-0002", 1, 2, TicketStatus.OPEN, TicketPriority.MEDIUM,
                "Sản phẩm bị lỗi - màn hình crack",
                "Khách nhận laptop bị vỡ màn hình, cần xử lý đổi/trả.",
                "Sản phẩm lỗi"),
            new TktSeed("TKT-2024-0003", 2, 1, TicketStatus.RESOLVED, TicketPriority.LOW,
                "Yêu cầu hóa đơn VAT",
                "Khách hàng doanh nghiệp cần xuất hóa đơn VAT cho đơn hàng tháng 1.",
                "Hóa đơn"),
            new TktSeed("TKT-2024-0004", 3, 3, TicketStatus.ESCALATED, TicketPriority.URGENT,
                "Thanh toán bị trừ tiền nhưng đơn thất bại",
                "Khách bị trừ 2.5 triệu nhưng đơn hàng không được xử lý. Cần hoàn tiền gấp.",
                "Thanh toán"),
            new TktSeed("TKT-2024-0005", 4, 2, TicketStatus.PENDING, TicketPriority.MEDIUM,
                "Yêu cầu đổi size áo",
                "Khách mua size M nhưng muốn đổi sang size L.",
                "Đổi trả"),
            new TktSeed("TKT-2024-0006", 5, 4, TicketStatus.OPEN, TicketPriority.LOW,
                "Hỏi về chính sách bảo hành",
                "Khách muốn biết thời gian và điều kiện bảo hành sản phẩm.",
                "Bảo hành"),
            new TktSeed("TKT-2024-0007", 6, 1, TicketStatus.IN_PROGRESS, TicketPriority.HIGH,
                "Tài khoản bị khóa không đăng nhập được",
                "Khách không đăng nhập được sau khi đổi mật khẩu.",
                "Tài khoản"),
            new TktSeed("TKT-2024-0008", 7, 2, TicketStatus.CLOSED, TicketPriority.LOW,
                "Cập nhật địa chỉ giao hàng",
                "Khách muốn thay đổi địa chỉ nhận hàng cho đơn hàng đang xử lý.",
                "Giao hàng"),
            new TktSeed("TKT-2024-0009", 8, 3, TicketStatus.OPEN, TicketPriority.URGENT,
                "Phát hiện gian lận thanh toán",
                "Nhiều giao dịch bất thường từ tài khoản này cần xác minh danh tính.",
                "Bảo mật"),
            new TktSeed("TKT-2024-0010", 9, 1, TicketStatus.RESOLVED, TicketPriority.MEDIUM,
                "Mã giảm giá không áp dụng được",
                "Khách dùng mã SALE30 nhưng hệ thống báo lỗi.",
                "Khuyến mãi"),
        };

        Channel firstChannel = channels.isEmpty() ? null : channels.get(0);
        for (TktSeed s : seeds) {
            Customer cu = customers.get(s.cuIdx() % customers.size());
            User agent  = agents.get(s.agIdx() % agents.size());
            int slaHours = s.priority() == TicketPriority.URGENT ? 2
                         : s.priority() == TicketPriority.HIGH   ? 8 : 24;

            Ticket ticket = ticketRepository.save(Ticket.builder()
                    .ticketNumber(s.num()).customer(cu).assignedAgent(agent).channel(firstChannel)
                    .title(s.title()).description(s.desc())
                    .status(s.status()).priority(s.priority()).category(s.category())
                    .slaDueAt(LocalDateTime.now().plusHours(slaHours))
                    .resolvedAt(s.status() == TicketStatus.RESOLVED || s.status() == TicketStatus.CLOSED
                            ? LocalDateTime.now().minusHours(2) : null)
                    .build());

            ticketCommentRepository.save(TicketComment.builder()
                    .ticket(ticket).author(agent)
                    .content("Đã tiếp nhận và đang xử lý yêu cầu của khách hàng.")
                    .internal(false).build());
        }
        log.info("Seeded {} tickets", seeds.length);
    }

    // ── Campaigns ─────────────────────────────────────────────────────────────

    private void seedCampaigns(List<User> agents) {
        if (campaignRepository.count() > 0) return;

        User creator = agents.get(0);
        Object[][] data = {
                {"Chương trình Tết Giáp Thìn 2024", CampaignType.EMAIL,     CampaignStatus.COMPLETED,
                 "Ưu đãi Tết - Giảm đến 50%",
                 "Kính gửi Quý khách, nhân dịp Tết Giáp Thìn 2024...", 5000, 4800, 4500, 1200},
                {"Flash Sale Cuối Tuần",             CampaignType.SMS,       CampaignStatus.RUNNING,
                 null, "Flash Sale: Giảm 40% chỉ 48h! Code: FLASH40",       2000, 1800, 1750, 350},
                {"Zalo ZNS - Xác nhận đơn hàng",    CampaignType.ZALO_ZNS,  CampaignStatus.RUNNING,
                 null, "Đơn hàng #{{order_id}} đã xác nhận và chuẩn bị giao.", 8500, 8200, 8100, 0},
                {"WhatsApp: Khách hàng VIP",         CampaignType.WHATSAPP,  CampaignStatus.SCHEDULED,
                 "Ưu đãi dành riêng cho VIP",
                 "Chào {{name}}, bạn được tặng mã VIP30 giảm 30%.",         500,  0,    0,    0},
                {"Email Newsletter Tháng 2",         CampaignType.EMAIL,     CampaignStatus.DRAFT,
                 "Tin tức & Ưu đãi tháng 2/2024",
                 "Xin chào {{name}}, đây là bản tin tháng 2...",            0,    0,    0,    0},
        };

        for (Object[] d : data) {
            campaignRepository.save(Campaign.builder()
                    .name((String) d[0]).type((CampaignType) d[1]).status((CampaignStatus) d[2])
                    .subject((String) d[3]).content((String) d[4])
                    .totalRecipients((int) d[5]).sentCount((int) d[6])
                    .deliveredCount((int) d[7]).readCount((int) d[8])
                    .scheduledAt(d[2] == CampaignStatus.SCHEDULED ? LocalDateTime.now().plusDays(3) : null)
                    .startedAt(d[2] == CampaignStatus.RUNNING || d[2] == CampaignStatus.COMPLETED
                            ? LocalDateTime.now().minusDays(1) : null)
                    .completedAt(d[2] == CampaignStatus.COMPLETED ? LocalDateTime.now().minusHours(6) : null)
                    .createdByEmail(creator.getEmail())
                    .build());
        }
        log.info("Seeded 5 campaigns");
    }

    // ── Knowledge Base ────────────────────────────────────────────────────────

    private void seedKnowledge() {
        if (knowledgeCategoryRepository.count() > 0) return;

        KnowledgeCategory cat1 = knowledgeCategoryRepository.save(KnowledgeCategory.builder()
                .name("Chính sách mua hàng").slug("chinh-sach-mua-hang")
                .description("Hướng dẫn và chính sách liên quan đến mua hàng").build());
        KnowledgeCategory cat2 = knowledgeCategoryRepository.save(KnowledgeCategory.builder()
                .name("Giao hàng & Vận chuyển").slug("giao-hang-van-chuyen")
                .description("Thông tin về giao hàng và vận chuyển").build());
        KnowledgeCategory cat3 = knowledgeCategoryRepository.save(KnowledgeCategory.builder()
                .name("Đổi trả & Bảo hành").slug("doi-tra-bao-hanh")
                .description("Chính sách đổi trả và bảo hành sản phẩm").build());
        KnowledgeCategory cat4 = knowledgeCategoryRepository.save(KnowledgeCategory.builder()
                .name("Thanh toán").slug("thanh-toan")
                .description("Các phương thức và hướng dẫn thanh toán").build());
        KnowledgeCategory cat5 = knowledgeCategoryRepository.save(KnowledgeCategory.builder()
                .name("Tài khoản & Bảo mật").slug("tai-khoan-bao-mat")
                .description("Quản lý tài khoản và bảo mật").build());

        Object[][] articles = {
                {"Chính sách đổi trả hàng hóa", cat3, ArticleStatus.PUBLISHED,
                 "Hướng dẫn đầy đủ về chính sách đổi trả trong 7 ngày.",
                 "# Chính sách đổi trả\n\n## Điều kiện\n- Còn nguyên tem/nhãn\n- Trong vòng 7 ngày\n- Có hóa đơn"},
                {"Hướng dẫn theo dõi đơn hàng", cat2, ArticleStatus.PUBLISHED,
                 "Cách kiểm tra trạng thái và vị trí đơn hàng.",
                 "# Theo dõi đơn hàng\n\n1. Đăng nhập tài khoản\n2. Vào **Đơn hàng của tôi**\n3. Click đơn cần xem"},
                {"Các phương thức thanh toán",   cat4, ArticleStatus.PUBLISHED,
                 "Tổng hợp các hình thức thanh toán được chấp nhận.",
                 "# Phương thức thanh toán\n\n- COD\n- Chuyển khoản ngân hàng\n- Ví điện tử (MoMo, ZaloPay)\n- Thẻ tín dụng\n- Trả góp 0%"},
                {"Bảo mật tài khoản",            cat5, ArticleStatus.PUBLISHED,
                 "Cách bảo vệ tài khoản khỏi các mối đe dọa.",
                 "# Bảo mật\n\n- Dùng mật khẩu mạnh 8+ ký tự\n- Bật xác thực 2 bước\n- Không chia sẻ thông tin đăng nhập"},
                {"Phí giao hàng và thời gian",   cat2, ArticleStatus.PUBLISHED,
                 "Bảng giá và thời gian giao hàng theo từng khu vực.",
                 "# Phí giao hàng\n\n| Khu vực | Phí | Thời gian |\n|---------|-----|----------|\n| TP.HCM | 0đ (>150k) | 1-2 ngày |\n| Hà Nội | 30.000đ | 2-3 ngày |"},
                {"Hướng dẫn dùng mã giảm giá",   cat1, ArticleStatus.PUBLISHED,
                 "Cách áp dụng voucher và mã khuyến mãi.",
                 "# Dùng mã giảm giá\n\n1. Thêm vào giỏ hàng\n2. Nhấn Checkout\n3. Nhập mã vào ô Voucher\n4. Nhấn Áp dụng"},
                {"Bảo hành sản phẩm điện tử",    cat3, ArticleStatus.PUBLISHED,
                 "Thời hạn và quy trình bảo hành sản phẩm điện tử.",
                 "# Bảo hành\n\n- Laptop: 12 tháng\n- Điện thoại: 12 tháng\n- Phụ kiện: 3-6 tháng"},
                {"FAQ - Câu hỏi thường gặp",      cat1, ArticleStatus.PUBLISHED,
                 "Tổng hợp các câu hỏi thường gặp từ khách hàng.",
                 "# FAQ\n\n**Q: Hủy đơn được không?** A: Trong 2 giờ sau khi đặt.\n\n**Q: Hàng chính hãng không?** A: 100% chính hãng."},
        };

        for (Object[] a : articles) {
            knowledgeArticleRepository.save(KnowledgeArticle.builder()
                    .title((String) a[0]).category((KnowledgeCategory) a[1])
                    .status((ArticleStatus) a[2]).summary((String) a[3]).content((String) a[4])
                    .slug(((String) a[0]).toLowerCase()
                            .replaceAll("[^a-z0-9\\s-]", "").replaceAll("\\s+", "-"))
                    .viewCount((int) (Math.random() * 500 + 50))
                    .publishedAt(LocalDateTime.now().minusDays((long) (Math.random() * 30 + 1)))
                    .build());
        }
        log.info("Seeded {} knowledge articles", articles.length);
    }

    // ── Surveys ───────────────────────────────────────────────────────────────

    private void seedSurveys(List<Customer> customers, List<User> agents) {
        if (surveyRepository.count() > 0) return;

        int[] ratings     = {5, 4, 5, 3, 5, 4, 5, 4, 2, 5, 4, 5};
        String[] feedbacks = {
                "Nhân viên rất nhiệt tình!", null,
                "Hỗ trợ tốt, giải quyết nhanh.", "Phải chờ lâu hơn mong đợi.",
                "Rất hài lòng!", null,
                "Chuyên nghiệp và thân thiện.", "Cần cải thiện thời gian phản hồi.",
                "Chưa giải quyết triệt để.", "Xuất sắc!",
                null, "Sẽ quay lại."
        };
        ChannelType[] chTypes = {
                ChannelType.FACEBOOK_MESSENGER, ChannelType.WHATSAPP, ChannelType.ZALO_OA,
                ChannelType.INSTAGRAM, ChannelType.WEBCHAT, ChannelType.EMAIL
        };

        for (int i = 0; i < ratings.length; i++) {
            Customer cu = customers.get(i % customers.size());
            User agent  = agents.get(i % agents.size());
            surveyRepository.save(Survey.builder()
                    .type(SurveyType.CSAT).rating(ratings[i]).feedback(feedbacks[i])
                    .customerId(cu.getId()).agentId(agent.getId())
                    .channel(chTypes[i % chTypes.length])
                    .build());
        }
        log.info("Seeded {} surveys", ratings.length);
    }

    // ── Loyalty ───────────────────────────────────────────────────────────────

    private void seedLoyalty(List<Customer> customers) {
        if (loyaltyProgramRepository.count() > 0) return;

        // Save program first (no tiers) to get the ID, then set bidirectional reference
        LoyaltyProgram program = loyaltyProgramRepository.save(LoyaltyProgram.builder()
                .name("Star Rewards Program")
                .description("Chương trình tích điểm dành cho khách hàng thân thiết")
                .status(LoyaltyStatus.ACTIVE).pointsPerAmount(1.0)
                .startDate(LocalDate.of(2024, 1, 1))
                .build());

        MembershipTier bronze   = MembershipTier.builder().loyaltyProgram(program).name("Bronze")
                .minPoints(0).maxPoints(999).sortOrder(1).badgeColor("#CD7F32").build();
        MembershipTier silver   = MembershipTier.builder().loyaltyProgram(program).name("Silver")
                .minPoints(1000).maxPoints(4999).sortOrder(2).badgeColor("#C0C0C0").build();
        MembershipTier gold     = MembershipTier.builder().loyaltyProgram(program).name("Gold")
                .minPoints(5000).maxPoints(19999).sortOrder(3).badgeColor("#FFD700").build();
        MembershipTier platinum = MembershipTier.builder().loyaltyProgram(program).name("Platinum")
                .minPoints(20000).maxPoints(Integer.MAX_VALUE).sortOrder(4).badgeColor("#E5E4E2").build();

        program.getTiers().addAll(List.of(bronze, silver, gold, platinum));
        program = loyaltyProgramRepository.save(program);

        // Use managed tier instances from the saved program (merge returns new managed copies)
        List<MembershipTier> savedTiers = program.getTiers().stream()
                .sorted(java.util.Comparator.comparingInt(MembershipTier::getSortOrder))
                .toList();
        MembershipTier savedBronze   = savedTiers.get(0);
        MembershipTier savedSilver   = savedTiers.get(1);
        MembershipTier savedGold     = savedTiers.get(2);
        MembershipTier savedPlatinum = savedTiers.get(3);

        for (int i = 0; i < Math.min(8, customers.size()); i++) {
            Customer cu = customers.get(i);
            if (customerLoyaltyRepository.existsByCustomerIdAndProgramId(cu.getId(), program.getId())) continue;

            int pts = switch (cu.getMemberRank()) {
                case DIAMOND  -> 25000;
                case PLATINUM -> 20000;
                case GOLD     -> 8000;
                case SILVER   -> 2500;
                case BRONZE   -> 500;
                default       -> 100;
            };

            MembershipTier tier = savedBronze;
            if (pts >= 20000) tier = savedPlatinum;
            else if (pts >= 5000) tier = savedGold;
            else if (pts >= 1000) tier = savedSilver;

            customerLoyaltyRepository.save(CustomerLoyalty.builder()
                    .customer(cu).program(program).currentTier(tier)
                    .currentPoints(pts)
                    .totalEarnedPoints(pts + (int) (Math.random() * 500))
                    .totalRedeemedPoints((int) (Math.random() * 200))
                    .joinedAt(LocalDateTime.now().minusDays((long) (Math.random() * 365 + 30)))
                    .build());
        }
        log.info("Seeded loyalty program with {} members", Math.min(8, customers.size()));
    }

    // ── Vouchers ──────────────────────────────────────────────────────────────

    private void seedVouchers(List<Customer> customers) {
        if (voucherRepository.count() > 0) return;

        Object[][] data = {
                {"WELCOME10",   "PERCENTAGE", 10.0,  0.0,      50000.0,  1000, true,  null},
                {"SALE30",      "PERCENTAGE", 30.0,  200000.0, 200000.0, 500,  true,  null},
                {"VIP50",       "PERCENTAGE", 50.0,  500000.0, 300000.0, 100,  true,  8},
                {"FREESHIP",    "FIXED",      30000.0,150000.0, 30000.0, 2000, true,  null},
                {"TETGIAPDHIN", "PERCENTAGE", 20.0,  100000.0, 150000.0, 888,  true,  null},
                {"FLASH40",     "PERCENTAGE", 40.0,  300000.0, 250000.0, 300,  true,  null},
                {"BIRTHDAY50K", "FIXED",      50000.0,200000.0, 50000.0, 50,   true,  0},
                {"SUMMER25",    "PERCENTAGE", 25.0,  150000.0, 100000.0, 200,  false, null},
        };

        for (Object[] d : data) {
            Integer custIdx = (Integer) d[7];
            UUID custId = (custIdx != null && custIdx < customers.size())
                    ? customers.get(custIdx).getId() : null;

            voucherRepository.save(Voucher.builder()
                    .code((String) d[0]).type((String) d[1])
                    .discountValue(new BigDecimal(d[2].toString()))
                    .minOrderAmount(new BigDecimal(d[3].toString()))
                    .maxDiscount(new BigDecimal(d[4].toString()))
                    .usageLimit((int) d[5]).usedCount((int) (Math.random() * 30))
                    .active((boolean) d[6]).customerId(custId)
                    .expiresAt(LocalDateTime.now().plusMonths(3))
                    .build());
        }
        log.info("Seeded {} vouchers", data.length);
    }
}
