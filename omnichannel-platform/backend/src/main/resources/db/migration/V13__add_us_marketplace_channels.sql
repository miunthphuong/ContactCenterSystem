-- V13__add_us_marketplace_channels.sql
-- Add US marketplace channels to the system

INSERT INTO channels (id, name, type, page_id, active, created_by, updated_by) VALUES
  ('c0000001-0000-0000-0000-000000000018', 'Amazon Marketplace', 'AMAZON', 'amazon_seller_001', false, 'system', 'system'),
  ('c0000001-0000-0000-0000-000000000019', 'eBay Marketplace', 'EBAY', 'ebay_seller_001', false, 'system', 'system'),
  ('c0000001-0000-0000-0000-000000000020', 'Etsy Shop', 'ETSY', 'etsy_shop_001', false, 'system', 'system'),
  ('c0000001-0000-0000-0000-000000000021', 'Walmart Marketplace', 'WALMART', 'walmart_seller_001', false, 'system', 'system'),
  ('c0000001-0000-0000-0000-000000000022', 'Best Buy Marketplace', 'BEST_BUY', 'bestbuy_seller_001', false, 'system', 'system'),
  ('c0000001-0000-0000-0000-000000000023', 'Target Marketplace', 'TARGET', 'target_seller_001', false, 'system', 'system'),
  ('c0000001-0000-0000-0000-000000000024', 'Home Depot Marketplace', 'HOME_DEPOT', 'homedepot_seller_001', false, 'system', 'system'),
  ('c0000001-0000-0000-0000-000000000025', 'Mercari Marketplace', 'MERCARI', 'mercari_seller_001', false, 'system', 'system');

-- Add US marketplace customers
INSERT INTO customers (id, full_name, phone, email, source, external_id, created_by, updated_by) VALUES
  ('d0000001-0000-0000-0000-000000000018', 'Amazon Buyer 001', '+1-800-123-4567', 'buyer@amazon-us.com', 'AMAZON', 'amazon_buyer_001', 'system', 'system'),
  ('d0000001-0000-0000-0000-000000000019', 'eBay Buyer 001', '+1-800-234-5678', 'buyer@ebay-us.com', 'EBAY', 'ebay_buyer_001', 'system', 'system'),
  ('d0000001-0000-0000-0000-000000000020', 'Etsy Buyer 001', '+1-800-345-6789', 'buyer@etsy-us.com', 'ETSY', 'etsy_buyer_001', 'system', 'system'),
  ('d0000001-0000-0000-0000-000000000021', 'Walmart Buyer 001', '+1-800-456-7890', 'buyer@walmart-us.com', 'WALMART', 'walmart_buyer_001', 'system', 'system'),
  ('d0000001-0000-0000-0000-000000000022', 'Best Buy Buyer 001', '+1-800-567-8901', 'buyer@bestbuy-us.com', 'BEST_BUY', 'bestbuy_buyer_001', 'system', 'system'),
  ('d0000001-0000-0000-0000-000000000023', 'Target Buyer 001', '+1-800-678-9012', 'buyer@target-us.com', 'TARGET', 'target_buyer_001', 'system', 'system'),
  ('d0000001-0000-0000-0000-000000000024', 'Home Depot Buyer 001', '+1-800-789-0123', 'buyer@homedepot-us.com', 'HOMEDEPOT', 'homedepot_buyer_001', 'system', 'system'),
  ('d0000001-0000-0000-0000-000000000025', 'Mercari Seller 001', '+1-800-890-1234', 'seller@mercari-us.com', 'MERCARI', 'mercari_seller_001', 'system', 'system');

-- Add sample conversations from US marketplaces
INSERT INTO conversations (id, customer_id, channel_id, status, priority, subject, last_message_content, last_message_at, unread_count, created_by, updated_by) VALUES
  ('f0000001-0000-0000-0000-000000000018', 'd0000001-0000-0000-0000-000000000018', 'c0000001-0000-0000-0000-000000000018', 'OPEN', 'MEDIUM', 'Amazon - Product Quality Question', 'Is this item authentic?', NOW(), 1, 'system', 'system'),
  ('f0000001-0000-0000-0000-000000000019', 'd0000001-0000-0000-0000-000000000019', 'c0000001-0000-0000-0000-000000000019', 'OPEN', 'MEDIUM', 'eBay - Shipping Delay', 'When will my order arrive?', NOW(), 1, 'system', 'system'),
  ('f0000001-0000-0000-0000-000000000020', 'd0000001-0000-0000-0000-000000000020', 'c0000001-0000-0000-0000-000000000020', 'OPEN', 'MEDIUM', 'Etsy - Custom Order Request', 'Can you customize this product?', NOW(), 1, 'system', 'system'),
  ('f0000001-0000-0000-0000-000000000021', 'd0000001-0000-0000-0000-000000000021', 'c0000001-0000-0000-0000-000000000021', 'OPEN', 'MEDIUM', 'Walmart - Item Availability', 'Do you have more in stock?', NOW(), 1, 'system', 'system'),
  ('f0000001-0000-0000-0000-000000000022', 'd0000001-0000-0000-0000-000000000022', 'c0000001-0000-0000-0000-000000000022', 'OPEN', 'MEDIUM', 'Best Buy - Product Warranty', 'What warranty is included?', NOW(), 1, 'system', 'system'),
  ('f0000001-0000-0000-0000-000000000023', 'd0000001-0000-0000-0000-000000000023', 'c0000001-0000-0000-0000-000000000023', 'OPEN', 'MEDIUM', 'Target - Return Policy', 'How do I return this?', NOW(), 1, 'system', 'system'),
  ('f0000001-0000-0000-0000-000000000024', 'd0000001-0000-0000-0000-000000000024', 'c0000001-0000-0000-0000-000000000024', 'OPEN', 'MEDIUM', 'Home Depot - Installation Service', 'Do you offer installation?', NOW(), 1, 'system', 'system'),
  ('f0000001-0000-0000-0000-000000000025', 'd0000001-0000-0000-0000-000000000025', 'c0000001-0000-0000-0000-000000000025', 'OPEN', 'MEDIUM', 'Mercari - Buyer Inquiry', 'Is this still available?', NOW(), 1, 'system', 'system');
