-- ============================================================
-- V5: Seed conversations with BOT messages for demo/testing
-- 3 chatbot-only conversations + 2 bot+agent conversations
-- ============================================================

-- ── New conversations with bot messages ───────────────────────────────────────
INSERT INTO conversations (id, customer_id, channel_id, assigned_agent_id, status, priority, subject, last_message_content, last_message_at, unread_count, created_by, updated_by) VALUES

  -- Bot-only: Zalo / Nguyễn Văn An - chưa có agent
  ('e0000005-0000-0000-0000-000000000001',
   'b0000001-0000-0000-0000-000000000001','c0000001-0000-0000-0000-000000000003',
   NULL,
   'OPEN','MEDIUM','Zalo: Hỏi giá tự động (Chatbot)',
   'Dạ, giá sản phẩm dao động từ 150.000đ đến 2.500.000đ tùy loại ạ.',
   NOW() - INTERVAL '1 hour', 1, 'system','system'),

  -- Bot-only: Facebook / Lê Minh Cường - chưa có agent
  ('e0000005-0000-0000-0000-000000000002',
   'b0000001-0000-0000-0000-000000000003','c0000001-0000-0000-0000-000000000001',
   NULL,
   'OPEN','LOW','Facebook: Hỏi giờ mở cửa (Chatbot)',
   'Shop hoạt động từ 8:00 đến 22:00 mỗi ngày bạn nhé!',
   NOW() - INTERVAL '3 hours', 0, 'system','system'),

  -- Bot-only: WhatsApp / Phạm Thị Dung - chưa có agent
  ('e0000005-0000-0000-0000-000000000003',
   'b0000001-0000-0000-0000-000000000004','c0000001-0000-0000-0000-000000000002',
   NULL,
   'OPEN','LOW','WhatsApp: Tra cứu đơn tự động (Chatbot)',
   'Đơn hàng của bạn đang được xử lý, dự kiến giao trong 2-3 ngày làm việc.',
   NOW() - INTERVAL '5 hours', 0, 'system','system'),

  -- Bot + Agent: Zalo / Hoàng Văn Đức - bot trả lời trước, agent tiếp nhận
  ('e0000005-0000-0000-0000-000000000004',
   'b0000001-0000-0000-0000-000000000005','c0000001-0000-0000-0000-000000000003',
   'a0000001-0000-0000-0000-000000000002',
   'ASSIGNED','HIGH','Zalo: Khiếu nại đơn hàng (Bot → Agent)',
   'Tôi đã tạo ticket khiếu nại #TKT-8899 cho bạn và sẽ phản hồi trong 24h.',
   NOW() - INTERVAL '30 minutes', 2, 'system','system'),

  -- Bot + Agent: Facebook / Vũ Thị Giang - bot chào, agent xử lý
  ('e0000005-0000-0000-0000-000000000005',
   'b0000001-0000-0000-0000-000000000006','c0000001-0000-0000-0000-000000000001',
   'a0000001-0000-0000-0000-000000000001',
   'IN_PROGRESS','MEDIUM','Facebook: Đổi trả sản phẩm (Bot → Agent)',
   'Chị vui lòng cung cấp thêm ảnh sản phẩm để em hỗ trợ nhanh nhất nhé.',
   NOW() - INTERVAL '2 hours', 1, 'system','system')

ON CONFLICT (id) DO NOTHING;

-- ── Messages for bot-only conversation 1 (Zalo / Nguyễn Văn An) ──────────────
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000005-0000-0000-0001-000000000001','e0000005-0000-0000-0000-000000000001',
   'CUSTOMER','b0000001-0000-0000-0000-000000000001','Nguyễn Văn An',
   'TEXT','Cho mình hỏi giá sản phẩm X bao nhiêu vậy?',
   true,'system','system'),

  ('f0000005-0000-0000-0001-000000000002','e0000005-0000-0000-0000-000000000001',
   'BOT',NULL,'IFD AI Assistant',
   'TEXT','Xin chào! Tôi là trợ lý AI tự động. Bạn đang hỏi về giá sản phẩm nào ạ?',
   true,'system','system'),

  ('f0000005-0000-0000-0001-000000000003','e0000005-0000-0000-0000-000000000001',
   'CUSTOMER','b0000001-0000-0000-0000-000000000001','Nguyễn Văn An',
   'TEXT','Sản phẩm đèn LED thông minh.',
   true,'system','system'),

  ('f0000005-0000-0000-0001-000000000004','e0000005-0000-0000-0000-000000000001',
   'BOT',NULL,'IFD AI Assistant',
   'TEXT','Dạ, giá sản phẩm dao động từ 150.000đ đến 2.500.000đ tùy loại ạ.',
   false,'system','system')

ON CONFLICT (id) DO NOTHING;

-- ── Messages for bot-only conversation 2 (Facebook / Lê Minh Cường) ──────────
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000005-0000-0000-0002-000000000001','e0000005-0000-0000-0000-000000000002',
   'CUSTOMER','b0000001-0000-0000-0000-000000000003','Lê Minh Cường',
   'TEXT','Shop ơi shop mở cửa mấy giờ vậy?',
   true,'system','system'),

  ('f0000005-0000-0000-0002-000000000002','e0000005-0000-0000-0000-000000000002',
   'BOT',NULL,'IFD AI Assistant',
   'TEXT','Xin chào! Shop hoạt động từ 8:00 đến 22:00 mỗi ngày bạn nhé!',
   true,'system','system'),

  ('f0000005-0000-0000-0002-000000000003','e0000005-0000-0000-0000-000000000002',
   'CUSTOMER','b0000001-0000-0000-0000-000000000003','Lê Minh Cường',
   'TEXT','Kể cả thứ 7 và chủ nhật không?',
   true,'system','system'),

  ('f0000005-0000-0000-0002-000000000004','e0000005-0000-0000-0000-000000000002',
   'BOT',NULL,'IFD AI Assistant',
   'TEXT','Dạ đúng rồi, kể cả thứ 7 và chủ nhật shop đều mở cửa nhé!',
   true,'system','system')

ON CONFLICT (id) DO NOTHING;

-- ── Messages for bot-only conversation 3 (WhatsApp / Phạm Thị Dung) ──────────
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000005-0000-0000-0003-000000000001','e0000005-0000-0000-0000-000000000003',
   'CUSTOMER','b0000001-0000-0000-0000-000000000004','Phạm Thị Dung',
   'TEXT','Cho tôi tra đơn hàng #WA-20240506 với.',
   true,'system','system'),

  ('f0000005-0000-0000-0003-000000000002','e0000005-0000-0000-0000-000000000003',
   'BOT',NULL,'IFD AI Assistant',
   'TEXT','Xin chào! Tôi đang tra cứu đơn hàng #WA-20240506 cho bạn, vui lòng chờ trong giây lát.',
   true,'system','system'),

  ('f0000005-0000-0000-0003-000000000003','e0000005-0000-0000-0000-000000000003',
   'BOT',NULL,'IFD AI Assistant',
   'TEXT','Đơn hàng của bạn đang được xử lý, dự kiến giao trong 2-3 ngày làm việc.',
   true,'system','system')

ON CONFLICT (id) DO NOTHING;

-- ── Messages for Bot+Agent conversation 4 (Zalo / Hoàng Văn Đức) ─────────────
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000005-0000-0000-0004-000000000001','e0000005-0000-0000-0000-000000000004',
   'CUSTOMER','b0000001-0000-0000-0000-000000000005','Hoàng Văn Đức',
   'TEXT','Tôi bị giao hàng sai sản phẩm, muốn khiếu nại.',
   true,'system','system'),

  ('f0000005-0000-0000-0004-000000000002','e0000005-0000-0000-0000-000000000004',
   'BOT',NULL,'IFD AI Assistant',
   'TEXT','Xin lỗi vì sự bất tiện này! Tôi sẽ kết nối bạn với nhân viên hỗ trợ ngay.',
   true,'system','system'),

  ('f0000005-0000-0000-0004-000000000003','e0000005-0000-0000-0000-000000000004',
   'SYSTEM',NULL,'System',
   'TEXT','Cuộc hội thoại đã được chuyển cho nhân viên Trần Văn Minh.',
   true,'system','system'),

  ('f0000005-0000-0000-0004-000000000004','e0000005-0000-0000-0000-000000000004',
   'AGENT','a0000001-0000-0000-0000-000000000002','Trần Văn Minh',
   'TEXT','Chào anh Đức! Em là Minh sẽ hỗ trợ anh. Anh vui lòng cho em biết mã đơn hàng bị giao sai?',
   true,'system','system'),

  ('f0000005-0000-0000-0004-000000000005','e0000005-0000-0000-0000-000000000004',
   'CUSTOMER','b0000001-0000-0000-0000-000000000005','Hoàng Văn Đức',
   'TEXT','Mã đơn ZL-20240506-99. Tôi đặt áo size XL nhưng nhận được size M.',
   true,'system','system'),

  ('f0000005-0000-0000-0004-000000000006','e0000005-0000-0000-0000-000000000004',
   'BOT',NULL,'IFD AI Assistant',
   'TEXT','Tôi đã tạo ticket khiếu nại #TKT-8899 cho bạn và sẽ phản hồi trong 24h.',
   false,'system','system')

ON CONFLICT (id) DO NOTHING;

-- ── Messages for Bot+Agent conversation 5 (Facebook / Vũ Thị Giang) ──────────
INSERT INTO messages (id, conversation_id, sender_type, sender_id, sender_name, message_type, content, is_read, created_by, updated_by) VALUES
  ('f0000005-0000-0000-0005-000000000001','e0000005-0000-0000-0000-000000000005',
   'CUSTOMER','b0000001-0000-0000-0000-000000000006','Vũ Thị Giang',
   'TEXT','Shop ơi sản phẩm tôi mua bị lỗi muốn đổi.',
   true,'system','system'),

  ('f0000005-0000-0000-0005-000000000002','e0000005-0000-0000-0000-000000000005',
   'BOT',NULL,'IFD AI Assistant',
   'TEXT','Xin chào! Tôi rất tiếc khi nghe bạn gặp vấn đề với sản phẩm. Để hỗ trợ đổi hàng, tôi sẽ kết nối bạn với nhân viên.',
   true,'system','system'),

  ('f0000005-0000-0000-0005-000000000003','e0000005-0000-0000-0000-000000000005',
   'SYSTEM',NULL,'System',
   'TEXT','Cuộc hội thoại đã được chuyển cho nhân viên Nguyễn Thị Lan.',
   true,'system','system'),

  ('f0000005-0000-0000-0005-000000000004','e0000005-0000-0000-0000-000000000005',
   'AGENT','a0000001-0000-0000-0000-000000000001','Nguyễn Thị Lan',
   'TEXT','Chào chị Giang! Em là Lan. Chị vui lòng cho em biết sản phẩm bị lỗi như thế nào ạ?',
   true,'system','system'),

  ('f0000005-0000-0000-0005-000000000005','e0000005-0000-0000-0000-000000000005',
   'CUSTOMER','b0000001-0000-0000-0000-000000000006','Vũ Thị Giang',
   'TEXT','Sản phẩm bị bể vỡ khi nhận hàng, tôi muốn đổi cái mới.',
   true,'system','system'),

  ('f0000005-0000-0000-0005-000000000006','e0000005-0000-0000-0000-000000000005',
   'AGENT','a0000001-0000-0000-0000-000000000001','Nguyễn Thị Lan',
   'TEXT','Chị vui lòng cung cấp thêm ảnh sản phẩm để em hỗ trợ nhanh nhất nhé.',
   false,'system','system')

ON CONFLICT (id) DO NOTHING;
