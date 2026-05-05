-- ============================================================
-- V3: Replace single conversation_id on tickets with n-n join table
-- Both ticket and conversation must belong to the same customer
-- (enforced at service layer)
-- ============================================================

-- Join table
CREATE TABLE ticket_conversations (
    ticket_id       UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    PRIMARY KEY (ticket_id, conversation_id)
);

CREATE INDEX idx_ticket_conv_ticket       ON ticket_conversations(ticket_id);
CREATE INDEX idx_ticket_conv_conversation ON ticket_conversations(conversation_id);

-- Migrate existing single-link data
INSERT INTO ticket_conversations (ticket_id, conversation_id)
SELECT id, conversation_id
FROM tickets
WHERE conversation_id IS NOT NULL;

-- Drop old scalar column
ALTER TABLE tickets DROP COLUMN conversation_id;
