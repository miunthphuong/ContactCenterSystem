-- Add extra campaigns so Infinite Scroll behavior is easy to verify on Campaigns page.
-- This migration is intentionally additive and does not modify previous migration files.

WITH already_seeded AS (
    SELECT EXISTS (
        SELECT 1
        FROM campaigns
        WHERE name = 'Demo Infinite Scroll Campaign 01'
    ) AS seeded
),
segment_pick AS (
    SELECT id
    FROM segments
    WHERE deleted = FALSE
    ORDER BY created_at ASC
    LIMIT 1
),
seed_rows AS (
    SELECT
        gs,
        CASE
            WHEN gs % 4 = 0 THEN 'EMAIL'
            WHEN gs % 4 = 1 THEN 'SMS'
            WHEN gs % 4 = 2 THEN 'ZALO_ZNS'
            ELSE 'PUSH_NOTIFICATION'
        END AS type,
        CASE
            WHEN gs % 5 = 0 THEN 'COMPLETED'
            WHEN gs % 5 = 1 THEN 'RUNNING'
            WHEN gs % 5 = 2 THEN 'SCHEDULED'
            WHEN gs % 5 = 3 THEN 'PAUSED'
            ELSE 'DRAFT'
        END AS status
    FROM generate_series(1, 30) AS gs
)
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
    created_by_email,
    deleted,
    created_at,
    updated_at
)
SELECT
    gen_random_uuid(),
    FORMAT('Demo Infinite Scroll Campaign %s', LPAD(seed_rows.gs::text, 2, '0')),
    seed_rows.type,
    seed_rows.status,
    FORMAT('Demo subject %s', seed_rows.gs),
    FORMAT('Demo content for infinite scroll item %s', seed_rows.gs),
    FORMAT('Auto-seeded sample campaign %s for paging verification.', seed_rows.gs),
    segment_pick.id,
    CASE WHEN seed_rows.status = 'SCHEDULED' THEN NOW() + (seed_rows.gs || ' hours')::interval ELSE NULL END,
    CASE WHEN seed_rows.status IN ('RUNNING', 'COMPLETED', 'PAUSED') THEN NOW() - ((31 - seed_rows.gs) || ' hours')::interval ELSE NULL END,
    CASE WHEN seed_rows.status = 'COMPLETED' THEN NOW() - ((30 - seed_rows.gs) || ' hours')::interval ELSE NULL END,
    100 + seed_rows.gs * 10,
    CASE WHEN seed_rows.status IN ('RUNNING', 'COMPLETED', 'PAUSED') THEN 60 + seed_rows.gs * 4 ELSE 0 END,
    CASE WHEN seed_rows.status IN ('RUNNING', 'COMPLETED', 'PAUSED') THEN 55 + seed_rows.gs * 4 ELSE 0 END,
    CASE WHEN seed_rows.status IN ('RUNNING', 'COMPLETED', 'PAUSED') THEN 30 + seed_rows.gs * 2 ELSE 0 END,
    CASE WHEN seed_rows.status IN ('RUNNING', 'COMPLETED', 'PAUSED') THEN 8 + seed_rows.gs ELSE 0 END,
    CASE WHEN seed_rows.status IN ('RUNNING', 'COMPLETED', 'PAUSED') THEN seed_rows.gs % 7 ELSE 0 END,
    'admin@omnichannel.com',
    FALSE,
    NOW() - ((31 - seed_rows.gs) || ' hours')::interval,
    NOW() - ((31 - seed_rows.gs) || ' hours')::interval
FROM seed_rows
LEFT JOIN segment_pick ON TRUE
CROSS JOIN already_seeded
WHERE already_seeded.seeded = FALSE;
