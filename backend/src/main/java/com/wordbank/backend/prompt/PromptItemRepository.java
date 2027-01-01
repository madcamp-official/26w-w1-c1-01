package com.wordbank.backend.prompt;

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

    enum Collection {
        DRAFT("user_prompt_items", "user_id"), SAVED("saved_prompt_items", "prompt_id");

        final String table;
        final String key;

        Collection(String table, String key) {
            this.table = table;
            this.key = key;
        }
    }

    List<PromptService.Item> list(Collection type, long owner) {
        String query = "SELECT t.slug, i.prompt_text FROM " + type.table +
                " i JOIN terms t ON i.term_id = t.id WHERE i." + type.key + " = ? ORDER BY i.position";
        return jdbc.query(query, (rs, n) -> new PromptService.Item(rs.getString(1), rs.getString(2)), owner);
    }

    void lockUser(long userId) {
        jdbc.queryForObject("SELECT id FROM users WHERE id = ? FOR UPDATE", Long.class, userId);
    }

    void replace(Collection type, long owner, List<PromptService.Item> items) {
        if (items.isEmpty()) {
            jdbc.update("DELETE FROM " + type.table + " WHERE " + type.key + " = ?", owner);
            return;
        }
        var slugs = items.stream().map(PromptService.Item::termId).toList();
        Map<String, Long> ids = new HashMap<>();
        named.query("SELECT slug, id FROM terms WHERE slug IN (:slugs)", Map.of("slugs", slugs),
                rs -> { ids.put(rs.getString(1), rs.getLong(2)); });
        if (ids.size() != slugs.size() || !ids.keySet().containsAll(slugs)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown or duplicate term");
        }

        jdbc.update("DELETE FROM " + type.table + " WHERE " + type.key + " = ?", owner);
        String insert = "INSERT INTO " + type.table + " (" + type.key +
                ", term_id, position, prompt_text) VALUES (?, ?, ?, ?)";
        jdbc.batchUpdate(insert, IntStream.range(0, items.size()).mapToObj(index -> {
            var item = items.get(index);
            return new Object[]{owner, ids.get(item.termId()), index, item.promptText()};
        }).toList());
    }
}
