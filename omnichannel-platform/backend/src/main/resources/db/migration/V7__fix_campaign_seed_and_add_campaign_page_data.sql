ALTER TABLE campaigns
    ADD COLUMN IF NOT EXISTS description TEXT;

-- Normalize legacy values that break enum mapping in JPA.
UPDATE campaigns
SET type = 'ZALO_ZNS'
WHERE type = 'ZALO_OA';

UPDATE campaigns
SET status = 'RUNNING'
WHERE status = 'ACTIVE';

INSERT INTO segments (id, name, description, customer_count, dynamic, created_by_email)
VALUES
    ('e2000001-0000-0000-0000-000000000004', 'Khách mua nhiều tháng gần đây', 'Khách có >= 3 đơn trong 60 ngày gần nhất', 4, true, 'admin@omnichannel.com'),
    ('e2000001-0000-0000-0000-000000000005', 'Khách có nguy cơ rời bỏ', 'Không tương tác trong 30-60 ngày, cần tái kích hoạt', 3, true, 'admin@omnichannel.com')
ON CONFLICT (id) DO NOTHING;

INSERT INTO campaigns (
    id,
    name,
    type,
    status,
    subject,
    content,
    description,
    segment_id,
    scheduled_at,
    started_at,
    completed_at,
    total_recipients,
    sent_count,
    delivered_count,
    read_count,
    click_count,
    failed_count,
    created_by_email
)
VALUES
    (
        'f2000001-0000-0000-0000-000000000005',
        'Ưu đãi nâng hạng thành viên tháng này',
        'EMAIL',
        'RUNNING',
        'Nâng hạng thành viên ngay hôm nay',
        'Xin chào {{name}}, bạn đủ điều kiện nhận ưu đãi nâng hạng với gói quà tặng 15%.',
        'Chiến dịch upsell khách trung thành trong quý hiện tại.',
        'e2000001-0000-0000-0000-000000000001',
        NOW() - INTERVAL '2 days',
        NOW() - INTERVAL '2 days',
        NULL,
        320,
        280,
        270,
        198,
        74,
        10,
        'admin@omnichannel.com'
    ),
    (
        'f2000001-0000-0000-0000-000000000006',
        'Khuyến mãi quay lại cho khách không hoạt động',
        'SMS',
        'SCHEDULED',
        'Mã ưu đãi comeback dành riêng cho bạn',
        'Nhận ngay mã COMEBACK20 giảm 20% khi mua sắm hôm nay. HSD 48h.',
        'Kéo khách quay lại bằng ưu đãi ngắn hạn qua SMS.',
        'e2000001-0000-0000-0000-000000000005',
        NOW() + INTERVAL '1 day',
        NULL,
        NULL,
        210,
        0,
        0,
        0,
        0,
        0,
        'admin@omnichannel.com'
    ),
    (
        'f2000001-0000-0000-0000-000000000007',
        'Broadcast ZNS sản phẩm mới',
        'ZALO_ZNS',
        'COMPLETED',
        'Bộ sưu tập mới đã lên kệ',
        'Mời bạn khám phá bộ sưu tập mới với quà tặng độc quyền cho 100 đơn đầu tiên.',
        'Thông báo sản phẩm mới trên kênh ZNS cho tệp khách active.',
        'e2000001-0000-0000-0000-000000000004',
        NOW() - INTERVAL '10 days',
        NOW() - INTERVAL '10 days',
        NOW() - INTERVAL '9 days',
        180,
        180,
        175,
        132,
        41,
        5,
        'admin@omnichannel.com'
    ),
    (
        'f2000001-0000-0000-0000-000000000008',
        'Thông báo flash voucher trong app',
        'PUSH_NOTIFICATION',
        'DRAFT',
        'Voucher flash đã sẵn sàng',
        'Mở app ngay để nhận voucher giới hạn số lượng trong 2 giờ tới.',
        'Chiến dịch push notification cho người dùng mobile app.',
        NULL,
        NULL,
        NULL,
        NULL,
        95,
        0,
        0,
        0,
        0,
        0,
        'admin@omnichannel.com'
    )
ON CONFLICT (id) DO NOTHING;
