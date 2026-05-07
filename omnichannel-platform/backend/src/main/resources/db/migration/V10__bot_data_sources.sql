-- Bot Data Sources: business-owned knowledge for RAG chatbot
CREATE TABLE IF NOT EXISTS bot_data_sources (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(255)    NOT NULL,
    type        VARCHAR(30)     NOT NULL,   -- URL | TEXT | FILE
    source_url  TEXT,
    status      VARCHAR(30)     NOT NULL DEFAULT 'PENDING',  -- PENDING | PROCESSING | READY | FAILED
    chunk_count INT             NOT NULL DEFAULT 0,
    error_msg   TEXT,
    created_at  TIMESTAMPTZ     NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ     NOT NULL DEFAULT now()
);

-- Chunked text content derived from each data source
CREATE TABLE IF NOT EXISTS bot_data_chunks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    data_source_id  UUID        NOT NULL REFERENCES bot_data_sources(id) ON DELETE CASCADE,
    chunk_index     INT         NOT NULL,
    content         TEXT        NOT NULL,
    source_title    VARCHAR(500),
    source_url      TEXT,
    search_vector   tsvector GENERATED ALWAYS AS (to_tsvector('simple', content)) STORED,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bot_data_chunks_source ON bot_data_chunks(data_source_id);
CREATE INDEX IF NOT EXISTS idx_bot_data_chunks_fts    ON bot_data_chunks USING GIN(search_vector);
