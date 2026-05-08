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
     * Diacritic-insensitive ILIKE search with unaccent.
     * Handles Vietnamese diacritics (ă, ê, ô, etc.) and accented characters.
     * Returns results where content matches query (ignoring diacritics).
     */
    @Query(value = """
        SELECT bc.* FROM bot_data_chunks bc
        JOIN bot_data_sources bds ON bc.data_source_id = bds.id
        WHERE bds.is_active = true
        AND (
            unaccent(bc.content) ILIKE '%' || unaccent(:query) || '%'
            OR bc.content ILIKE '%' || :query || '%'
        )
        ORDER BY CASE 
            WHEN bc.content ILIKE '%' || :query || '%' THEN 0  -- Exact match first
            ELSE 1
        END,
        char_length(bc.content) ASC
        LIMIT :limit
        """, nativeQuery = true)
    List<BotDataChunk> searchByUnaccent(@Param("query") String query,
                                        @Param("limit") int limit);

    /**
     * Fallback keyword search - tries all keywords, not just first.
     * Searches in content with ILIKE patterns.
     */
    @Query(value = """
        SELECT bc.* FROM bot_data_chunks bc
        JOIN bot_data_sources bds ON bc.data_source_id = bds.id
        WHERE bds.is_active = true
        AND bc.content ILIKE CONCAT('%', :keyword, '%')
        ORDER BY char_length(bc.content) ASC
        LIMIT :limit
        """, nativeQuery = true)
    List<BotDataChunk> searchByKeyword(@Param("keyword") String keyword,
                                        @Param("limit") int limit);

    /**
     * Search by multiple keywords - tries to match ANY of the keywords.
     * Useful for multi-word queries where not all words might be in sequence.
     */
    @Query(value = """
        SELECT bc.* FROM bot_data_chunks bc
        JOIN bot_data_sources bds ON bc.data_source_id = bds.id
        WHERE bds.is_active = true
        AND (
            unaccent(bc.content) ILIKE '%' || unaccent(:keyword1) || '%'
            OR unaccent(bc.content) ILIKE '%' || unaccent(:keyword2) || '%'
            OR bc.content ILIKE '%' || :keyword1 || '%'
            OR bc.content ILIKE '%' || :keyword2 || '%'
        )
        ORDER BY 
            CASE WHEN bc.content ILIKE '%' || :keyword1 || '%' AND bc.content ILIKE '%' || :keyword2 || '%' THEN 0
            WHEN unaccent(bc.content) ILIKE '%' || unaccent(:keyword1) || '%' AND unaccent(bc.content) ILIKE '%' || unaccent(:keyword2) || '%' THEN 1
            ELSE 2 END,
            char_length(bc.content) ASC
        LIMIT :limit
        """, nativeQuery = true)
    List<BotDataChunk> searchByMultipleKeywords(@Param("keyword1") String keyword1,
                                                 @Param("keyword2") String keyword2,
                                                 @Param("limit") int limit);
}
