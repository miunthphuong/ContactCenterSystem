-- Fix password hashes that used $2y$ prefix (PHP BCrypt) which Spring Security rejects.
-- Replaces with $2a$ prefix hashes for the same default password: Admin@123
-- Safe to re-run: uses WHERE to scope only the affected seed accounts.

UPDATE users
SET password = '$2a$10$8gcFQRv79isMWXzJKswycuocyT28HGo3PLxHGUI8GLfxSEO/BwuRy'
WHERE email IN (
  'admin@omnichannel.com',
  'lan.nguyen@omnichannel.com',
  'minh.tran@omnichannel.com',
  'hoa.le@omnichannel.com',
  'tuan.pham@omnichannel.com',
  'mai.hoang@omnichannel.com'
)
AND password LIKE '$2y$%';
