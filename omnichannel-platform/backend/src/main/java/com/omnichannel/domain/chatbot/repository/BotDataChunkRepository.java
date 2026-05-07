package com.omnichannel.domain.chatbot.repository;

import com.omnichannel.domain.chatbot.entity.BotDataChunk;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface BotDataChunkRepository extends JpaRepository<BotDataChunk, UUID> {

    List<BotDataChunk> findByDataSourceId(UUID dataSourceId);

    void deleteByDataSourceId(UUID dataSourceId);

    /**
     * Full-text search using PostgreSQL tsvector GIN index.
     * Returns top {@code limit} chunks from ACTIVE sources only.
     */
    @Query(value = """
        SELECT bc.* FROM bot_data_chunks bc
        JOIN bot_data_sources bds ON bc.data_source_id = bds.id
        WHERE bds.is_active = true
        AND bc.search_vector @@ websearch_to_tsquery('simple', :query)
        ORDER BY ts_rank(bc.search_vector, websearch_to_tsquery('simple', :query)) DESC
        LIMIT :limit
        """, nativeQuery = true)
    List<BotDataChunk> searchRelevantChunks(@Param("query") String query,
                                             @Param("limit") int limit);

    /**
     * Fallback ILIKE search when FTS yields no results.
     * Only searches in ACTIVE sources.
     */
    @Query(value = """
        SELECT bc.* FROM bot_data_chunks bc
        JOIN bot_data_sources bds ON bc.data_source_id = bds.id
        WHERE bds.is_active = true
        AND bc.content ILIKE CONCAT('%', :keyword, '%')
        LIMIT :limit
        """, nativeQuery = true)
    List<BotDataChunk> searchByKeyword(@Param("keyword") String keyword,
                                        @Param("limit") int limit);
}
