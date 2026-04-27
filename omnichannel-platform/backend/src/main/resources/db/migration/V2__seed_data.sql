-- ============================================================
-- Omnichannel CRM Platform - Seed Data
-- Applied once by Flyway; ON CONFLICT DO NOTHING for idempotency
-- All passwords = Admin@123
-- ============================================================

-- ── Agents ────────────────────────────────────────────────────────────────────
INSERT INTO users (id, full_name, email, password, role, status, department, created_by, updated_by) VALUES
  ('a0000001-0000-0000-0000-000000000001','Nguyễn Thị Lan',  'lan.nguyen@omnichannel.com',  '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVKIUi','AGENT','ACTIVE','Sales','system','system'),
  ('a0000001-0000-0000-0000-000000000002','Trần Văn Minh',   'minh.tran@omnichannel.com',   '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVKIUi','AGENT','ACTIVE','Support','system','system'),
  ('a0000001-0000-0000-0000-000000000003','Lê Thị Hoa',      'hoa.le@omnichannel.com',      '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVKIUi','AGENT','ACTIVE','Support','system','system'),
  ('a0000001-0000-0000-0000-000000000004','Phạm Văn Tuấn',   'tuan.pham@omnichannel.com',   '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVKIUi','AGENT','ACTIVE','Technical','system','system'),
  ('a0000001-0000-0000-0000-000000000005','Hoàng Thị Mai',   'mai.hoang@omnichannel.com',   '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVKIUi','MANAGER','ACTIVE','Management','system','system')
ON CONFLICT (email) DO NOTHING;

-- ── Channels ──────────────────────────────────────────────────────────────────
INSERT INTO channels (id, name, type, page_id, active, created_by, updated_by) VALUES
  ('c0000001-0000-0000-0000-000000000001','Facebook Messenger','FACEBOOK_MESSENGER','fb_page_001',true,'system','system'),
  ('c0000001-0000-0000-0000-000000000002','WhatsApp Business', 'WHATSAPP',          'wa_84901234567',true,'system','system'),
  ('c0000001-0000-0000-0000-000000000003','Zalo OA',           'ZALO_OA',           'zalo_oa_001',true,'system','system'),
  ('c0000001-0000-0000-0000-000000000004','Instagram Direct',  'INSTAGRAM',         'ig_page_001',true,'system','system'),
  ('c0000001-0000-0000-0000-000000000005','Email Support',     'EMAIL',             'support@brand.vn',true,'system','system'),
  ('c0000001-0000-0000-0000-000000000006','Website Chat',      'WEBCHAT',           'web_001',true,'system','system'),
  ('c0000001-0000-0000-0000-000000000007','Telegram Bot',      'TELEGRAM',          'tg_bot_001',true,'system','system'),
  ('c0000001-0000-0000-0000-000000000008','SMS Gateway',       'SMS',               'sms_001',true,'system','system'),
  ('c0000001-0000-0000-0000-000000000009','Shopee Chat',       'SHOPEE',            'shopee_001',true,'system','system'),
  ('c0000001-0000-0000-0000-000000000010','Lazada Chat',       'LAZADA',            'lazada_001',true,'system','system')
ON CONFLICT (id) DO NOTHING;

-- ── Customers ─────────────────────────────────────────────────────────────────
INSERT INTO customers (id, full_name, phone, email, gender, member_rank, stage, total_points, lifetime_value, source, country, created_by, updated_by) VALUES
  ('b0000001-0000-0000-0000-000000000001','Nguyễn Văn An',   '0901234501','an.nguyen@gmail.com',   'MALE',  'GOLD',   'LOYAL',    3200, 15600000,'FACEBOOK','VN','system','system'),
  ('b0000001-0000-0000-0000-000000000002','Trần Thị Bích',   '0901234502','bich.tran@gmail.com',   'FEMALE','SILVER', 'ACTIVE',   1500,  8200000,'ZALO',   'VN','system','system'),
  ('b0000001-0000-0000-0000-000000000003','Lê Minh Cường',   '0901234503','cuong.le@gmail.com',    'MALE',  'NONE',   'NEW',         0,        0,'WEBSITE','VN','system','system'),
  ('b0000001-0000-0000-0000-000000000004','Phạm Thị Dung',   '0901234504','dung.pham@gmail.com',   'FEMALE','BRONZE', 'ACTIVE',    450,  2100000,'SHOPEE', 'VN','system','system'),
  ('b0000001-0000-0000-0000-000000000005','Hoàng Văn Đức',   '0901234505','duc.hoang@gmail.com',   'MALE',  'GOLD',   'VIP',      5800, 32000000,'REFERRAL','VN','system','system'),
  ('b0000001-0000-0000-0000-000000000006','Vũ Thị Giang',    '0901234506','giang.vu@gmail.com',    'FEMALE','NONE',   'NEW',         0,        0,'INSTAGRAM','VN','system','system'),
  ('b0000001-0000-0000-0000-000000000007','Đặng Quốc Hùng',  '0901234507','hung.dang@gmail.com',   'MALE',  'SILVER', 'ACTIVE',   2100,  9800000,'WHATSAPP','VN','system','system'),
  ('b0000001-0000-0000-0000-000000000008','Bùi Thị Lan',     '0901234508','lan.bui@gmail.com',     'FEMALE','BRONZE', 'CHURNED',   320,  1400000,'EMAIL',  'VN','system','system'),
  ('b0000001-0000-0000-0000-000000000009','Ngô Văn Mạnh',    '0901234509','manh.ngo@gmail.com',    'MALE',  'NONE',   'PROSPECT',    0,        0,'LAZADA', 'VN','system','system'),
  ('b0000001-0000-0000-0000-000000000010','Tô Thị Ngọc',     '0901234510','ngoc.to@gmail.com',     'FEMALE','GOLD',   'VIP',      4100, 24000000,'TELEGRAM','VN','system','system')
ON CONFLICT (id) DO NOTHING;

-- ── Customer Tags ─────────────────────────────────────────────────────────────
INSERT INTO customer_tags (id, customer_id, name, color, created_by, updated_by) VALUES
  ('d0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000001','VIP','#f59e0b','system','system'),
  ('d0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000001','Tiềm năng','#6366f1','system','system'),
  ('d0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000005','VIP','#f59e0b','system','system'),
  ('d0000001-0000-0000-0000-000000000004','b0000001-0000-0000-0000-000000000007','Khách quen','#10b981','system','system'),
  ('d0000001-0000-0000-0000-000000000005','b0000001-0000-0000-0000-000000000010','VIP','#f59e0b','system','system')
ON CONFLICT (id) DO NOTHING;

-- ── Conversations ─────────────────────────────────────────────────────────────
INSERT INTO conversations (id, customer_id, channel_id, assigned_agent_id, status, priority, subject, last_message_content, last_message_at, unread_count, created_by, updated_by) VALUES
  -- Facebook Messenger conversations
  ('e0000001-0000-0000-0000-000000000001',
   'b0000001-0000-0000-0000-000000000001','c0000001-0000-0000-0000-000000000001',
   'a0000001-0000-0000-0000-000000000001',
   'OPEN','HIGH','Hỏi về sản phẩm mới',
   'Bạn có thể cho tôi xem catalog không?',
   NOW() - INTERVAL '2 hours', 2, 'system','system'),

  ('e0000001-0000-0000-0000-000000000002',
   'b0000001-0000-0000-0000-000000000002','c0000001-0000-0000-0000-000000000001',
   'a0000001-0000-0000-0000-000000000002',
   'RESOLVED','MEDIUM','Khiếu nại đơn hàng #FB2024-001',
   'Cảm ơn bạn đã phản hồi, vấn đề đã được giải quyết.',
   NOW() - INTERVAL '1 day', 0, 'system','system'),

  -- WhatsApp conversations
  ('e0000001-0000-0000-0000-000000000003',
   'b0000001-0000-0000-0000-000000000003','c0000001-0000-0000-0000-000000000002',
   'a0000001-0000-0000-0000-000000000001',
   'OPEN','MEDIUM','Tư vấn mua hàng lần đầu',
   'Cho tôi hỏi sản phẩm này có bảo hành không?',
   NOW() - INTERVAL '30 minutes', 1, 'system','system'),

  ('e0000001-0000-0000-0000-000000000004',
   'b0000001-0000-0000-0000-000000000007','c0000001-0000-0000-0000-000000000002',
   'a0000001-0000-0000-0000-000000000003',
   'OPEN','LOW','Theo dõi đơn hàng WA-2024',
   'Đơn hàng của bạn đang được vận chuyển.',
   NOW() - INTERVAL '4 hours', 0, 'system','system'),

  -- Zalo OA conversations
  ('e0000001-0000-0000-0000-000000000005',
   'b0000001-0000-0000-0000-000000000005','c0000001-0000-0000-0000-000000000003',
   'a0000001-0000-0000-0000-000000000002',
   'OPEN','HIGH','Đặt hàng số lượng lớn',
   'Tôi muốn đặt 50 sản phẩm, có giảm giá không?',
   NOW() - INTERVAL '1 hour', 3, 'system','system'),

  ('e0000001-0000-0000-0000-000000000006',
   'b0000001-0000-0000-0000-000000000002','c0000001-0000-0000-0000-000000000003',
   NULL,
   'PENDING','MEDIUM','Yêu cầu hỗ trợ kỹ thuật',
   'Ứng dụng của tôi không đăng nhập được.',
   NOW() - INTERVAL '3 hours', 1, 'system','system'),

  -- Instagram conversations
  ('e0000001-0000-0000-0000-000000000007',
   'b0000001-0000-0000-0000-000000000006','c0000001-0000-0000-0000-000000000004',
   'a0000001-0000-0000-0000-000000000001',
   'OPEN','LOW','Hỏi về chương trình KM',
   'Sale cuối tuần này là bao nhiêu %?',
   NOW() - INTERVAL '45 minutes', 1, 'system','system'),

  -- Email conversations
  ('e0000001-0000-0000-0000-000000000008',
   'b0000001-0000-0000-0000-000000000008','c0000001-0000-0000-0000-000000000005',
   'a0000001-0000-0000-0000-000000000004',
   'OPEN','HIGH','Yêu cầu hoàn tiền đơn hàng #ORD-8821',
   'Tôi đã gửi email hoàn tiền từ 3 ngày trước nhưng chưa được xử lý.',
   NOW() - INTERVAL '6 hours', 2, 'system','system'),

  -- Website Chat conversations
  ('e0000001-0000-0000-0000-000000000009',
   'b0000001-0000-0000-0000-000000000009','c0000001-0000-0000-0000-000000000006',
   'a0000001-0000-0000-0000-000000000003',
   'OPEN','MEDIUM','Hỗ trợ thanh toán online',
   'Tôi không thanh toán được bằng thẻ Visa.',
   NOW() - INTERVAL '20 minutes', 2, 'system','system'),

  -- Telegram conversations
  ('e0000001-0000-0000-0000-000000000010',
   'b0000001-0000-0000-0000-000000000010','c0000001-0000-0000-0000-000000000007',
   'a0000001-0000-0000-0000-000000000002',
   'RESOLVED','LOW','Hỏi giờ làm việc',
   'Cảm ơn, tôi sẽ liên hệ trong giờ hành chính.',
   NOW() - INTERVAL '2 days', 0, 'system','system'),

  -- Shopee Chat conversations
  ('e0000001-0000-0000-0000-000000000011',
   'b0000001-0000-0000-0000-000000000004','c0000001-0000-0000-0000-000000000009',
   'a0000001-0000-0000-0000-000000000001',
   'OPEN','MEDIUM','Shopee - Hỏi về màu sắc sản phẩm',
   'Shop có màu xanh không ạ?',
   NOW() - INTERVAL '1 hour', 1, 'system','system'),

  -- Lazada Chat conversations
  ('e0000001-0000-0000-0000-000000000012',
   'b0000001-0000-0000-0000-000000000009','c0000001-0000-0000-0000-000000000010',
   'a0000001-0000-0000-0000-000000000004',
   'OPEN','LOW','Lazada - Giao hàng chậm',
   'Đơn hàng đã đặt 5 ngày nhưng chưa nhận được.',
   NOW() - INTERVAL '2 hours', 1, 'system','system')
ON CONFLICT (id) DO NOTHING;

-- ── Messages ──────────────────────────────────────────────────────────────────

-- Conv 1 - Facebook / Nguyễn Văn An (OPEN, HIGH)
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0001-000000000001','e0000001-0000-0000-0000-000000000001','CUSTOMER','b0000001-0000-0000-0000-000000000001','Nguyễn Văn An','TEXT','Xin chào, tôi muốn hỏi về sản phẩm mới nhất của bạn.',true,'system','system'),
  ('f0000001-0000-0000-0001-000000000002','e0000001-0000-0000-0000-000000000001','AGENT','a0000001-0000-0000-0000-000000000001','Nguyễn Thị Lan','TEXT','Xin chào anh An! Chúng tôi vừa ra mắt dòng sản phẩm mới mùa Thu 2024. Anh quan tâm đến danh mục nào ạ?',true,'system','system'),
  ('f0000001-0000-0000-0001-000000000003','e0000001-0000-0000-0000-000000000001','CUSTOMER','b0000001-0000-0000-0000-000000000001','Nguyễn Văn An','TEXT','Tôi muốn xem dòng đồ gia dụng thông minh.',true,'system','system'),
  ('f0000001-0000-0000-0001-000000000004','e0000001-0000-0000-0000-000000000001','AGENT','a0000001-0000-0000-0000-000000000001','Nguyễn Thị Lan','TEXT','Dạ, chúng tôi có rất nhiều sản phẩm gia dụng thông minh tích hợp AI. Để tôi gửi catalog cho anh nhé!',true,'system','system'),
  ('f0000001-0000-0000-0001-000000000005','e0000001-0000-0000-0000-000000000001','CUSTOMER','b0000001-0000-0000-0000-000000000001','Nguyễn Văn An','TEXT','Bạn có thể cho tôi xem catalog không?',false,'system','system')
ON CONFLICT (id) DO NOTHING;

-- Conv 2 - Facebook / Trần Thị Bích (RESOLVED)
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0002-000000000001','e0000001-0000-0000-0000-000000000002','CUSTOMER','b0000001-0000-0000-0000-000000000002','Trần Thị Bích','TEXT','Tôi đặt đơn hàng #FB2024-001 nhưng nhận được sản phẩm bị lỗi.',true,'system','system'),
  ('f0000001-0000-0000-0002-000000000002','e0000001-0000-0000-0000-000000000002','AGENT','a0000001-0000-0000-0000-000000000002','Trần Văn Minh','TEXT','Chào chị Bích! Xin lỗi vì sự cố này. Cho em xem ảnh sản phẩm bị lỗi nhé.',true,'system','system'),
  ('f0000001-0000-0000-0002-000000000003','e0000001-0000-0000-0000-000000000002','CUSTOMER','b0000001-0000-0000-0000-000000000002','Trần Thị Bích','TEXT','Đây là ảnh. Sản phẩm bị trầy xước và không bật được.',true,'system','system'),
  ('f0000001-0000-0000-0002-000000000004','e0000001-0000-0000-0000-000000000002','AGENT','a0000001-0000-0000-0000-000000000002','Trần Văn Minh','TEXT','Em đã xác nhận lỗi sản phẩm. Chúng tôi sẽ đổi hàng mới miễn phí trong 3 ngày làm việc.',true,'system','system'),
  ('f0000001-0000-0000-0002-000000000005','e0000001-0000-0000-0000-000000000002','CUSTOMER','b0000001-0000-0000-0000-000000000002','Trần Thị Bích','TEXT','Cảm ơn bạn đã phản hồi, vấn đề đã được giải quyết.',true,'system','system')
ON CONFLICT (id) DO NOTHING;

-- Conv 3 - WhatsApp / Lê Minh Cường (OPEN, khách mới)
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0003-000000000001','e0000001-0000-0000-0000-000000000003','CUSTOMER','b0000001-0000-0000-0000-000000000003','Lê Minh Cường','TEXT','Hello, tôi muốn mua sản phẩm của bạn nhưng chưa biết bắt đầu từ đâu.',true,'system','system'),
  ('f0000001-0000-0000-0003-000000000002','e0000001-0000-0000-0000-000000000003','AGENT','a0000001-0000-0000-0000-000000000001','Nguyễn Thị Lan','TEXT','Chào anh Cường! Rất vui được hỗ trợ anh. Anh đang tìm kiếm sản phẩm gì ạ?',true,'system','system'),
  ('f0000001-0000-0000-0003-000000000003','e0000001-0000-0000-0000-000000000003','CUSTOMER','b0000001-0000-0000-0000-000000000003','Lê Minh Cường','TEXT','Cho tôi hỏi sản phẩm này có bảo hành không?',false,'system','system')
ON CONFLICT (id) DO NOTHING;

-- Conv 4 - WhatsApp / Đặng Quốc Hùng (OPEN, theo dõi đơn hàng)
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0004-000000000001','e0000001-0000-0000-0000-000000000004','CUSTOMER','b0000001-0000-0000-0000-000000000007','Đặng Quốc Hùng','TEXT','Cho tôi hỏi đơn hàng WA-2024 của tôi đang ở đâu vậy?',true,'system','system'),
  ('f0000001-0000-0000-0004-000000000002','e0000001-0000-0000-0000-000000000004','AGENT','a0000001-0000-0000-0000-000000000003','Lê Thị Hoa','TEXT','Chào anh Hùng! Để em kiểm tra hệ thống nhé.',true,'system','system'),
  ('f0000001-0000-0000-0004-000000000003','e0000001-0000-0000-0000-000000000004','AGENT','a0000001-0000-0000-0000-000000000003','Lê Thị Hoa','TEXT','Đơn hàng của bạn đang được vận chuyển.',true,'system','system')
ON CONFLICT (id) DO NOTHING;

-- Conv 5 - Zalo / Hoàng Văn Đức (OPEN, HIGH - đặt số lượng lớn)
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0005-000000000001','e0000001-0000-0000-0000-000000000005','CUSTOMER','b0000001-0000-0000-0000-000000000005','Hoàng Văn Đức','TEXT','Xin chào, tôi là đại lý và muốn đặt hàng số lượng lớn.',true,'system','system'),
  ('f0000001-0000-0000-0005-000000000002','e0000001-0000-0000-0000-000000000005','AGENT','a0000001-0000-0000-0000-000000000002','Trần Văn Minh','TEXT','Chào anh Đức! Rất vui được hỗ trợ đại lý. Anh muốn đặt bao nhiêu sản phẩm ạ?',true,'system','system'),
  ('f0000001-0000-0000-0005-000000000003','e0000001-0000-0000-0000-000000000005','CUSTOMER','b0000001-0000-0000-0000-000000000005','Hoàng Văn Đức','TEXT','Tôi muốn đặt 50 sản phẩm, có giảm giá không?',false,'system','system')
ON CONFLICT (id) DO NOTHING;

-- Conv 6 - Zalo / Trần Thị Bích (PENDING - kỹ thuật)
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0006-000000000001','e0000001-0000-0000-0000-000000000006','CUSTOMER','b0000001-0000-0000-0000-000000000002','Trần Thị Bích','TEXT','Tôi tải ứng dụng nhưng không đăng nhập được, báo lỗi 403.',true,'system','system'),
  ('f0000001-0000-0000-0006-000000000002','e0000001-0000-0000-0000-000000000006','SYSTEM',NULL,'Bot','TEXT','Cảm ơn bạn đã liên hệ! Yêu cầu hỗ trợ kỹ thuật đã được ghi nhận. Nhân viên sẽ phản hồi trong 30 phút.',true,'system','system'),
  ('f0000001-0000-0000-0006-000000000003','e0000001-0000-0000-0000-000000000006','CUSTOMER','b0000001-0000-0000-0000-000000000002','Trần Thị Bích','TEXT','Ứng dụng của tôi không đăng nhập được.',false,'system','system')
ON CONFLICT (id) DO NOTHING;

-- Conv 7 - Instagram / Vũ Thị Giang (OPEN, hỏi khuyến mãi)
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0007-000000000001','e0000001-0000-0000-0000-000000000007','CUSTOMER','b0000001-0000-0000-0000-000000000006','Vũ Thị Giang','TEXT','Hi! Mình thấy trên Instagram có đăng sale tuần này 😊',true,'system','system'),
  ('f0000001-0000-0000-0007-000000000002','e0000001-0000-0000-0000-000000000007','AGENT','a0000001-0000-0000-0000-000000000001','Nguyễn Thị Lan','TEXT','Chào bạn Giang! Đúng vậy, cuối tuần này chúng tôi có chương trình sale lớn!',true,'system','system'),
  ('f0000001-0000-0000-0007-000000000003','e0000001-0000-0000-0000-000000000007','CUSTOMER','b0000001-0000-0000-0000-000000000006','Vũ Thị Giang','TEXT','Sale cuối tuần này là bao nhiêu %?',false,'system','system')
ON CONFLICT (id) DO NOTHING;

-- Conv 8 - Email / Bùi Thị Lan (OPEN, HIGH - hoàn tiền)
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0008-000000000001','e0000001-0000-0000-0000-000000000008','CUSTOMER','b0000001-0000-0000-0000-000000000008','Bùi Thị Lan','TEXT','Kính gửi Bộ phận Hỗ trợ, Tôi đã đặt hàng #ORD-8821 ngày 20/10/2024 và đã thanh toán 2.500.000đ. Tuy nhiên sản phẩm bị lỗi và tôi yêu cầu hoàn tiền. Trân trọng.',true,'system','system'),
  ('f0000001-0000-0000-0008-000000000002','e0000001-0000-0000-0000-000000000008','AGENT','a0000001-0000-0000-0000-000000000004','Phạm Văn Tuấn','TEXT','Kính chào chị Lan, Chúng tôi đã nhận được yêu cầu hoàn tiền. Đội xử lý sẽ liên hệ chị trong 24h. Xin lỗi về sự bất tiện.',true,'system','system'),
  ('f0000001-0000-0000-0008-000000000003','e0000001-0000-0000-0000-000000000008','CUSTOMER','b0000001-0000-0000-0000-000000000008','Bùi Thị Lan','TEXT','Tôi đã gửi email hoàn tiền từ 3 ngày trước nhưng chưa được xử lý.',false,'system','system')
ON CONFLICT (id) DO NOTHING;

-- Conv 9 - WebChat / Ngô Văn Mạnh (OPEN, thanh toán)
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0009-000000000001','e0000001-0000-0000-0000-000000000009','CUSTOMER','b0000001-0000-0000-0000-000000000009','Ngô Văn Mạnh','TEXT','Chào, tôi không thanh toán được, bị báo lỗi.',true,'system','system'),
  ('f0000001-0000-0000-0009-000000000002','e0000001-0000-0000-0000-000000000009','AGENT','a0000001-0000-0000-0000-000000000003','Lê Thị Hoa','TEXT','Chào anh Mạnh! Anh đang dùng loại thẻ gì và gặp lỗi gì ạ?',true,'system','system'),
  ('f0000001-0000-0000-0009-000000000003','e0000001-0000-0000-0000-000000000009','CUSTOMER','b0000001-0000-0000-0000-000000000009','Ngô Văn Mạnh','TEXT','Tôi không thanh toán được bằng thẻ Visa.',false,'system','system')
ON CONFLICT (id) DO NOTHING;

-- Conv 10 - Telegram / Tô Thị Ngọc (RESOLVED)
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0010-000000000001','e0000001-0000-0000-0000-000000000010','CUSTOMER','b0000001-0000-0000-0000-000000000010','Tô Thị Ngọc','TEXT','Shop làm việc từ mấy giờ đến mấy giờ vậy?',true,'system','system'),
  ('f0000001-0000-0000-0010-000000000002','e0000001-0000-0000-0000-000000000010','AGENT','a0000001-0000-0000-0000-000000000002','Trần Văn Minh','TEXT','Chào chị Ngọc! Shop làm việc từ 8:00 - 22:00 tất cả các ngày trong tuần.',true,'system','system'),
  ('f0000001-0000-0000-0010-000000000003','e0000001-0000-0000-0000-000000000010','CUSTOMER','b0000001-0000-0000-0000-000000000010','Tô Thị Ngọc','TEXT','Cảm ơn, tôi sẽ liên hệ trong giờ hành chính.',true,'system','system')
ON CONFLICT (id) DO NOTHING;

-- Conv 11 - Shopee / Phạm Thị Dung
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0011-000000000001','e0000001-0000-0000-0000-000000000011','CUSTOMER','b0000001-0000-0000-0000-000000000004','Phạm Thị Dung','TEXT','Shop ơi, sản phẩm này có màu xanh dương không ạ?',true,'system','system'),
  ('f0000001-0000-0000-0011-000000000002','e0000001-0000-0000-0000-000000000011','AGENT','a0000001-0000-0000-0000-000000000001','Nguyễn Thị Lan','TEXT','Chào bạn! Sản phẩm này hiện có màu xanh dương, đỏ và trắng nhé.',true,'system','system'),
  ('f0000001-0000-0000-0011-000000000003','e0000001-0000-0000-0000-000000000011','CUSTOMER','b0000001-0000-0000-0000-000000000004','Phạm Thị Dung','TEXT','Shop có màu xanh không ạ?',false,'system','system')
ON CONFLICT (id) DO NOTHING;

-- Conv 12 - Lazada / Ngô Văn Mạnh (OPEN, giao hàng chậm)
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0012-000000000001','e0000001-0000-0000-0000-000000000012','CUSTOMER','b0000001-0000-0000-0000-000000000009','Ngô Văn Mạnh','TEXT','Đơn hàng tôi đặt trên Lazada đã 5 ngày chưa nhận được. Mã đơn LZD-2024-9988.',true,'system','system'),
  ('f0000001-0000-0000-0012-000000000002','e0000001-0000-0000-0000-000000000012','AGENT','a0000001-0000-0000-0000-000000000004','Phạm Văn Tuấn','TEXT','Chào anh Mạnh! Để em liên hệ đơn vị vận chuyển kiểm tra nhé.',true,'system','system'),
  ('f0000001-0000-0000-0012-000000000003','e0000001-0000-0000-0000-000000000012','CUSTOMER','b0000001-0000-0000-0000-000000000009','Ngô Văn Mạnh','TEXT','Đơn hàng đã đặt 5 ngày nhưng chưa nhận được.',false,'system','system')
ON CONFLICT (id) DO NOTHING;

-- ── Tickets ───────────────────────────────────────────────────────────────────
INSERT INTO tickets (id, ticket_number, customer_id, assigned_agent_id, channel_id, conversation_id, title, description, status, priority, category, sla_due_at, created_by, updated_by) VALUES
  ('a2000001-0000-0000-0000-000000000001','TKT-2024-0001',
   'b0000001-0000-0000-0000-000000000008','a0000001-0000-0000-0000-000000000004',
   'c0000001-0000-0000-0000-000000000005','e0000001-0000-0000-0000-000000000008',
   'Yêu cầu hoàn tiền đơn #ORD-8821',
   'Khách hàng yêu cầu hoàn tiền 2.500.000đ vì sản phẩm bị lỗi.',
   'OPEN','HIGH','Billing',
   NOW() + INTERVAL '24 hours','system','system'),

  ('a2000001-0000-0000-0000-000000000002','TKT-2024-0002',
   'b0000001-0000-0000-0000-000000000003','a0000001-0000-0000-0000-000000000004',
   'c0000001-0000-0000-0000-000000000002',NULL,
   'Lỗi đăng nhập ứng dụng - mã 403',
   'Khách hàng mới không thể đăng nhập, báo lỗi HTTP 403 Forbidden.',
   'IN_PROGRESS','MEDIUM','Technical',
   NOW() + INTERVAL '48 hours','system','system'),

  ('a2000001-0000-0000-0000-000000000003','TKT-2024-0003',
   'b0000001-0000-0000-0000-000000000009','a0000001-0000-0000-0000-000000000003',
   'c0000001-0000-0000-0000-000000000006','e0000001-0000-0000-0000-000000000009',
   'Lỗi thanh toán thẻ Visa',
   'Khách hàng không thể hoàn tất thanh toán qua thẻ Visa trên website.',
   'OPEN','MEDIUM','Payment',
   NOW() + INTERVAL '48 hours','system','system'),

  ('a2000001-0000-0000-0000-000000000004','TKT-2024-0004',
   'b0000001-0000-0000-0000-000000000002','a0000001-0000-0000-0000-000000000002',
   'c0000001-0000-0000-0000-000000000001','e0000001-0000-0000-0000-000000000002',
   'Khiếu nại sản phẩm lỗi - đơn #FB2024-001',
   'Sản phẩm nhận được bị trầy xước và không bật được.',
   'RESOLVED','HIGH','Returns',
   NOW() - INTERVAL '1 day','system','system'),

  ('a2000001-0000-0000-0000-000000000005','TKT-2024-0005',
   'b0000001-0000-0000-0000-000000000009','a0000001-0000-0000-0000-000000000004',
   'c0000001-0000-0000-0000-000000000010','e0000001-0000-0000-0000-000000000012',
   'Giao hàng chậm - Lazada #LZD-2024-9988',
   'Đơn hàng đặt ngày 22/10 nhưng đến ngày 27/10 vẫn chưa nhận được.',
   'OPEN','LOW','Shipping',
   NOW() + INTERVAL '72 hours','system','system')
ON CONFLICT (ticket_number) DO NOTHING;

-- ── Ticket Comments ───────────────────────────────────────────────────────────
INSERT INTO ticket_comments (id, ticket_id, author_id, content, internal, created_by, updated_by) VALUES
  ('b2000001-0000-0000-0000-000000000001','a2000001-0000-0000-0000-000000000001','a0000001-0000-0000-0000-000000000004','Đã liên hệ bộ phận kế toán để xử lý hoàn tiền. Dự kiến 3-5 ngày làm việc.',true,'system','system'),
  ('b2000001-0000-0000-0000-000000000002','a2000001-0000-0000-0000-000000000002','a0000001-0000-0000-0000-000000000004','Kiểm tra log server: IP khách hàng bị block do đăng nhập sai 5 lần. Cần reset.',true,'system','system'),
  ('b2000001-0000-0000-0000-000000000003','a2000001-0000-0000-0000-000000000003','a0000001-0000-0000-0000-000000000003','Đã báo cáo lên đội kỹ thuật thanh toán. Đang chờ phản hồi từ cổng thanh toán.',true,'system','system'),
  ('b2000001-0000-0000-0000-000000000004','a2000001-0000-0000-0000-000000000004','a0000001-0000-0000-0000-000000000002','Đã xác nhận đổi hàng. Giao hàng viên sẽ đến nhà lấy hàng lỗi ngày mai.',false,'system','system')
ON CONFLICT (id) DO NOTHING;

-- ── Knowledge Categories ──────────────────────────────────────────────────────
INSERT INTO knowledge_categories (id, name, slug, description, sort_order, created_by, updated_by) VALUES
  ('c2000001-0000-0000-0000-000000000001','Hướng dẫn sử dụng','huong-dan-su-dung','Hướng dẫn sử dụng sản phẩm và dịch vụ',1,'system','system'),
  ('c2000001-0000-0000-0000-000000000002','Chính sách & Điều khoản','chinh-sach-dieu-khoan','Chính sách bảo hành, đổi trả và các điều khoản',2,'system','system'),
  ('c2000001-0000-0000-0000-000000000003','Câu hỏi thường gặp','cau-hoi-thuong-gap','FAQ - Giải đáp các thắc mắc phổ biến',3,'system','system'),
  ('c2000001-0000-0000-0000-000000000004','Kỹ thuật & Troubleshooting','ky-thuat-troubleshooting','Hỗ trợ kỹ thuật và xử lý sự cố',4,'system','system'),
  ('c2000001-0000-0000-0000-000000000005','Thanh toán & Vận chuyển','thanh-toan-van-chuyen','Hướng dẫn thanh toán và chính sách vận chuyển',5,'system','system')
ON CONFLICT (slug) DO NOTHING;

-- ── Knowledge Articles ────────────────────────────────────────────────────────
INSERT INTO knowledge_articles (id, title, slug, content, summary, category_id, status, author_id, published_at, view_count, created_by, updated_by) VALUES
  ('d2000001-0000-0000-0000-000000000001',
   'Hướng dẫn đăng ký tài khoản và đăng nhập',
   'huong-dan-dang-ky-tai-khoan',
   '## Đăng ký tài khoản\n1. Truy cập website\n2. Click "Đăng ký"\n3. Điền thông tin: Email, Mật khẩu, Họ tên\n4. Xác nhận email\n\n## Đăng nhập\n1. Nhập email và mật khẩu\n2. Click "Đăng nhập"\n3. Nếu quên mật khẩu, click "Quên mật khẩu"',
   'Hướng dẫn chi tiết đăng ký tài khoản mới và cách đăng nhập vào hệ thống.',
   'c2000001-0000-0000-0000-000000000001','PUBLISHED','a0000001-0000-0000-0000-000000000005',
   NOW() - INTERVAL '30 days',245,'system','system'),

  ('d2000001-0000-0000-0000-000000000002',
   'Chính sách đổi trả hàng hóa',
   'chinh-sach-doi-tra-hang-hoa',
   '## Điều kiện đổi trả\n- Trong vòng 30 ngày kể từ ngày nhận hàng\n- Sản phẩm còn nguyên tem nhãn\n- Có hóa đơn mua hàng\n\n## Quy trình đổi trả\n1. Liên hệ CSKH qua hotline hoặc chat\n2. Mô tả lý do đổi trả\n3. Đóng gói sản phẩm\n4. Gửi hàng về kho theo địa chỉ được cung cấp',
   'Chính sách đổi trả và hoàn tiền chi tiết cho khách hàng.',
   'c2000001-0000-0000-0000-000000000002','PUBLISHED','a0000001-0000-0000-0000-000000000005',
   NOW() - INTERVAL '25 days',189,'system','system'),

  ('d2000001-0000-0000-0000-000000000003',
   'Xử lý lỗi không đăng nhập được (403 Forbidden)',
   'xu-ly-loi-403-forbidden',
   '## Nguyên nhân\n- Tài khoản bị khóa do đăng nhập sai nhiều lần\n- IP bị chặn tạm thời\n\n## Cách khắc phục\n1. Đợi 30 phút và thử lại\n2. Liên hệ CSKH để mở khóa tài khoản\n3. Cung cấp email đăng ký và CMND để xác minh danh tính',
   'Hướng dẫn xử lý khi gặp lỗi 403 Forbidden khi đăng nhập.',
   'c2000001-0000-0000-0000-000000000004','PUBLISHED','a0000001-0000-0000-0000-000000000004',
   NOW() - INTERVAL '15 days',312,'system','system'),

  ('d2000001-0000-0000-0000-000000000004',
   'Các phương thức thanh toán được chấp nhận',
   'phuong-thuc-thanh-toan',
   '## Thanh toán trực tuyến\n- Thẻ Visa, Mastercard, JCB\n- Ví điện tử: MoMo, ZaloPay, VNPay\n- Chuyển khoản ngân hàng\n\n## Thanh toán khi nhận hàng (COD)\n- Áp dụng cho đơn hàng dưới 10 triệu đồng\n- Có mặt để nhận và kiểm tra hàng',
   'Danh sách các phương thức thanh toán và hướng dẫn thanh toán online.',
   'c2000001-0000-0000-0000-000000000005','PUBLISHED','a0000001-0000-0000-0000-000000000005',
   NOW() - INTERVAL '20 days',178,'system','system'),

  ('d2000001-0000-0000-0000-000000000005',
   'Chương trình tích điểm và ưu đãi thành viên',
   'chuong-trinh-tich-diem',
   '## Cách tích điểm\n- Mua hàng: 1 điểm / 10.000đ\n- Đánh giá sản phẩm: 5 điểm\n- Giới thiệu bạn bè: 50 điểm\n\n## Hạng thành viên\n- Đồng: 0 - 499 điểm\n- Bạc: 500 - 1.999 điểm\n- Vàng: 2.000 - 4.999 điểm\n- Kim cương: 5.000+ điểm',
   'Hướng dẫn chương trình tích điểm và quyền lợi từng hạng thành viên.',
   'c2000001-0000-0000-0000-000000000003','PUBLISHED','a0000001-0000-0000-0000-000000000005',
   NOW() - INTERVAL '10 days',421,'system','system'),

  ('d2000001-0000-0000-0000-000000000006',
   'Thời gian và phí vận chuyển',
   'thoi-gian-phi-van-chuyen',
   '## Thời gian giao hàng\n- Nội thành TP.HCM & Hà Nội: 1-2 ngày\n- Tỉnh thành khác: 3-5 ngày\n- Vùng sâu vùng xa: 5-7 ngày\n\n## Phí vận chuyển\n- Đơn hàng trên 500.000đ: MIỄN PHÍ\n- Đơn hàng dưới 500.000đ: 30.000đ',
   'Thông tin về thời gian giao hàng và chính sách miễn phí vận chuyển.',
   'c2000001-0000-0000-0000-000000000005','PUBLISHED','a0000001-0000-0000-0000-000000000005',
   NOW() - INTERVAL '12 days',267,'system','system'),

  ('d2000001-0000-0000-0000-000000000007',
   'Bảo hành sản phẩm - Điều kiện và thủ tục',
   'bao-hanh-san-pham',
   '## Thời gian bảo hành\n- Điện tử: 12 tháng\n- Gia dụng: 24 tháng\n- Phụ kiện: 6 tháng\n\n## Điều kiện bảo hành\n- Sản phẩm trong thời hạn bảo hành\n- Lỗi do nhà sản xuất (không bảo hành hỏng hóc do người dùng)',
   'Chính sách bảo hành sản phẩm theo từng danh mục.',
   'c2000001-0000-0000-0000-000000000002','PUBLISHED','a0000001-0000-0000-0000-000000000005',
   NOW() - INTERVAL '18 days',156,'system','system'),

  ('d2000001-0000-0000-0000-000000000008',
   'Hướng dẫn sử dụng voucher và mã giảm giá',
   'huong-dan-su-dung-voucher',
   '## Cách áp dụng voucher\n1. Thêm sản phẩm vào giỏ hàng\n2. Tiến hành thanh toán\n3. Nhập mã voucher vào ô "Mã khuyến mãi"\n4. Click "Áp dụng"\n\n## Lưu ý\n- Mỗi đơn hàng chỉ áp dụng 1 voucher\n- Voucher không áp dụng cùng với các chương trình giảm giá khác',
   'Hướng dẫn chi tiết cách sử dụng voucher và mã giảm giá khi mua hàng.',
   'c2000001-0000-0000-0000-000000000003','PUBLISHED','a0000001-0000-0000-0000-000000000005',
   NOW() - INTERVAL '8 days',198,'system','system')
ON CONFLICT (slug) DO NOTHING;

-- ── Segments ──────────────────────────────────────────────────────────────────
INSERT INTO segments (id, name, description, customer_count, dynamic, created_by_email) VALUES
  ('e2000001-0000-0000-0000-000000000001','Khách VIP','Khách hàng hạng Vàng và Kim Cương',3,true,'admin@omnichannel.com'),
  ('e2000001-0000-0000-0000-000000000002','Khách hàng mới','Khách chưa mua hàng lần nào',2,true,'admin@omnichannel.com'),
  ('e2000001-0000-0000-0000-000000000003','Khách không hoạt động','Khách không tương tác trong 60 ngày',1,false,'admin@omnichannel.com')
ON CONFLICT (id) DO NOTHING;

-- ── Campaigns ─────────────────────────────────────────────────────────────────
INSERT INTO campaigns (id, name, type, status, subject, content, segment_id, total_recipients, sent_count, delivered_count, read_count, created_by_email) VALUES
  ('f2000001-0000-0000-0000-000000000001',
   'Chào mừng khách hàng mới','EMAIL','COMPLETED',
   'Chào mừng bạn đến với Omnichannel Store!',
   'Xin chào {{name}}, cảm ơn bạn đã đăng ký. Dùng mã WELCOME10 giảm 10% đơn đầu tiên.',
   'e2000001-0000-0000-0000-000000000002',2,2,2,1,'admin@omnichannel.com'),

  ('f2000001-0000-0000-0000-000000000002',
   'Flash Sale Cuối Tuần','SMS','ACTIVE',
   NULL,
   'FLASH SALE! Giảm 30% tất cả sản phẩm từ 20h-22h T7 CN. Dùng mã FLASH30. HSD: 27/10/2024',
   'e2000001-0000-0000-0000-000000000001',3,3,3,2,'admin@omnichannel.com'),

  ('f2000001-0000-0000-0000-000000000003',
   'Re-engage khách không hoạt động','EMAIL','DRAFT',
   'Chúng tôi nhớ bạn! Có ưu đãi đặc biệt dành cho bạn',
   'Xin chào {{name}}, đã lâu không gặp. Chúng tôi có món quà nhỏ: voucher 50.000đ chờ bạn.',
   'e2000001-0000-0000-0000-000000000003',1,0,0,0,'admin@omnichannel.com'),

  ('f2000001-0000-0000-0000-000000000004',
   'Thông báo chương trình tích điểm','ZALO_OA','SCHEDULED',
   'Nâng hạng thành viên - Ưu đãi tháng 11',
   'Tích điểm tháng 11 x2! Mua hàng từ 500K được 200 điểm thưởng. Áp dụng đến 30/11/2024.',
   'e2000001-0000-0000-0000-000000000001',3,0,0,0,'admin@omnichannel.com')
ON CONFLICT (id) DO NOTHING;

-- ── Vouchers ──────────────────────────────────────────────────────────────────
INSERT INTO vouchers (id, code, type, discount_value, min_order_amount, max_discount, usage_limit, used_count, expires_at, active, created_by, updated_by) VALUES
  ('a3000001-0000-0000-0000-000000000001','WELCOME10','PERCENT',10,200000,100000,100,12,NOW() + INTERVAL '60 days',true,'system','system'),
  ('a3000001-0000-0000-0000-000000000002','FLASH30',  'PERCENT',30,500000,300000,200,45,NOW() + INTERVAL '3 days', true,'system','system'),
  ('a3000001-0000-0000-0000-000000000003','SAVE50K',  'FIXED',  50000,300000,NULL,   50, 8,NOW() + INTERVAL '30 days',true,'system','system'),
  ('a3000001-0000-0000-0000-000000000004','VIP20',    'PERCENT',20,1000000,500000,50, 3,NOW() + INTERVAL '90 days',true,'system','system'),
  ('a3000001-0000-0000-0000-000000000005','SHIP0',    'FIXED',  30000,NULL,   30000,  500,89,NOW() + INTERVAL '45 days',true,'system','system'),
  ('a3000001-0000-0000-0000-000000000006','EXPIRED10','PERCENT',10,100000,NULL,   20, 20,NOW() - INTERVAL '1 day', false,'system','system')
ON CONFLICT (code) DO NOTHING;

-- ── Loyalty Program Tiers ─────────────────────────────────────────────────────
-- Reference the seeded loyalty program from V1
-- We don't know its ID, so we create a new one with a fixed ID
INSERT INTO loyalty_programs (id, name, description, status, points_per_amount, start_date, created_by, updated_by) VALUES
  ('b3000001-0000-0000-0000-000000000001','Chương trình VIP 2024','Tích điểm đổi quà cho khách hàng thân thiết','ACTIVE',0.001,'2024-01-01','system','system')
ON CONFLICT (id) DO NOTHING;

INSERT INTO membership_tiers (id, loyalty_program_id, name, min_points, max_points, benefits, badge_color, sort_order, created_by, updated_by) VALUES
  ('c3000001-0000-0000-0001-000000000001','b3000001-0000-0000-0000-000000000001','Đồng',   0,    499,'Giảm 2% cho đơn hàng tiếp theo','#cd7f32',1,'system','system'),
  ('c3000001-0000-0000-0001-000000000002','b3000001-0000-0000-0000-000000000001','Bạc',    500, 1999,'Giảm 5%, miễn phí vận chuyển','#c0c0c0',2,'system','system'),
  ('c3000001-0000-0000-0001-000000000003','b3000001-0000-0000-0000-000000000001','Vàng',  2000, 4999,'Giảm 10%, ưu tiên hỗ trợ','#ffd700',3,'system','system'),
  ('c3000001-0000-0000-0001-000000000004','b3000001-0000-0000-0000-000000000001','Kim Cương',5000,9999999,'Giảm 15%, dịch vụ VIP 24/7','#b9f2ff',4,'system','system')
ON CONFLICT (id) DO NOTHING;

-- ── Customer Loyalty Enrollments ─────────────────────────────────────────────
-- loyalty_program_id = V1 DDL column; program_id = JPA entity column — both NOT NULL, both same value
INSERT INTO customer_loyalty (id, customer_id, loyalty_program_id, program_id, current_tier_id, current_points, total_earned_points, total_redeemed_points, joined_at, created_by, updated_by) VALUES
  ('d3000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000001','b3000001-0000-0000-0000-000000000001','b3000001-0000-0000-0000-000000000001','c3000001-0000-0000-0001-000000000003',3200,3200,0,NOW() - INTERVAL '180 days','system','system'),
  ('d3000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000002','b3000001-0000-0000-0000-000000000001','b3000001-0000-0000-0000-000000000001','c3000001-0000-0000-0001-000000000002',1500,1800,300,NOW() - INTERVAL '90 days','system','system'),
  ('d3000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000005','b3000001-0000-0000-0000-000000000001','b3000001-0000-0000-0000-000000000001','c3000001-0000-0000-0001-000000000004',5800,6200,400,NOW() - INTERVAL '365 days','system','system'),
  ('d3000001-0000-0000-0000-000000000004','b0000001-0000-0000-0000-000000000007','b3000001-0000-0000-0000-000000000001','b3000001-0000-0000-0000-000000000001','c3000001-0000-0000-0001-000000000003',2100,2500,400,NOW() - INTERVAL '120 days','system','system'),
  ('d3000001-0000-0000-0000-000000000005','b0000001-0000-0000-0000-000000000010','b3000001-0000-0000-0000-000000000001','b3000001-0000-0000-0000-000000000001','c3000001-0000-0000-0001-000000000003',4100,4100,0,NOW() - INTERVAL '200 days','system','system')
ON CONFLICT (customer_id, loyalty_program_id) DO NOTHING;

-- ── Surveys ───────────────────────────────────────────────────────────────────
INSERT INTO surveys (id, type, conversation_id, agent_id, customer_id, rating, feedback, channel, created_by, updated_by) VALUES
  ('e3000001-0000-0000-0000-000000000001','CSAT','e0000001-0000-0000-0000-000000000002','a0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000002',5,'Nhân viên rất nhiệt tình và giải quyết nhanh chóng!','FACEBOOK_MESSENGER','system','system'),
  ('e3000001-0000-0000-0000-000000000002','CSAT','e0000001-0000-0000-0000-000000000010','a0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000010',4,'Hỗ trợ tốt, phản hồi nhanh.','TELEGRAM','system','system'),
  ('e3000001-0000-0000-0000-000000000003','NPS',NULL,'a0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000001',9,'Tôi sẽ giới thiệu cho bạn bè!','FACEBOOK_MESSENGER','system','system'),
  ('e3000001-0000-0000-0000-000000000004','CSAT','e0000001-0000-0000-0000-000000000004','a0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000007',3,'Thời gian chờ hơi lâu nhưng cuối cùng cũng được giải quyết.','WHATSAPP','system','system')
ON CONFLICT (id) DO NOTHING;
