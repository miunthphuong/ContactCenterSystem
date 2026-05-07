-- V14__activate_us_marketplace_channels.sql
-- Activate all US marketplace channels

UPDATE channels SET active = true 
WHERE type IN ('AMAZON', 'EBAY', 'ETSY', 'WALMART', 'BEST_BUY', 'TARGET', 'HOME_DEPOT', 'MERCARI');
