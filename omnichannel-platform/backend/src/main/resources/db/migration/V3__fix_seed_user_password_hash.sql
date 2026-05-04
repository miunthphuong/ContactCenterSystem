-- Fix seeded users password hash to match default password: Admin@123
-- This migration is idempotent and safe to run multiple times.

UPDATE users
SET password = '$2y$10$//HN06eymMMmnmueUb.Wu.vralxQ2XFV7.iOO2S6TobFaHS4tqyRe'
WHERE email IN (
  'admin@omnichannel.com',
  'lan.nguyen@omnichannel.com',
  'minh.tran@omnichannel.com',
  'hoa.le@omnichannel.com',
  'tuan.pham@omnichannel.com',
  'mai.hoang@omnichannel.com'
);
