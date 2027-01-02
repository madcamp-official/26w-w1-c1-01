package com.wordbank.backend.prompt;

import com.wordbank.backend.catalog.CatalogRepository;
import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.stream.IntStream;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;

@Repository
@RequiredArgsConstructor
class PromptItemRepository {
    private final JdbcTemplate jdbc;
    private final NamedParameterJdbcTemplate named;

    List<PromptService.Item> list(long promptId) {
        return jdbc.query("""
                SELECT t.slug, i.prompt_text FROM saved_prompt_items i
                JOIN terms t ON i.term_id = t.id WHERE i.prompt_id = ? ORDER BY i.position
                """, (rs, n) -> new PromptService.Item(rs.getString(1), rs.getString(2)), promptId);
    }

    void lockUser(long userId) {
        jdbc.queryForObject("SELECT id FROM users WHERE id = ? FOR UPDATE", Long.class, userId);
    }

    void replace(long promptId, List<PromptService.Item> items) {
        var slugs = items.stream().map(PromptService.Item::termId).toList();
        Map<String, Long> ids = new HashMap<>();
        // A retired term can stay in its original snapshot, but cannot be added to another.
        named.query("""
                SELECT t.slug, t.id FROM terms t JOIN term_groups g ON t.term_group_id = g.id
                JOIN categories c ON g.category_id = c.id
                LEFT JOIN saved_prompt_items i ON i.term_id = t.id AND i.prompt_id = :prompt
                WHERE t.slug IN (:slugs) AND (c.slug <> :retired OR i.term_id IS NOT NULL)
                """, Map.of("slugs", slugs, "prompt", promptId, "retired", CatalogRepository.RETIRED_CATEGORY),
                rs -> { ids.put(rs.getString(1), rs.getLong(2)); });
        if (ids.size() != slugs.size() || !ids.keySet().containsAll(slugs)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown or duplicate term");
        }

        jdbc.update("DELETE FROM saved_prompt_items WHERE prompt_id = ?", promptId);
        String insert = "INSERT INTO saved_prompt_items (prompt_id, term_id, position, prompt_text) VALUES (?, ?, ?, ?)";
        jdbc.batchUpdate(insert, IntStream.range(0, items.size()).mapToObj(index -> {
            var item = items.get(index);
            return new Object[]{promptId, ids.get(item.termId()), index, item.promptText()};
        }).toList());
    }
}
