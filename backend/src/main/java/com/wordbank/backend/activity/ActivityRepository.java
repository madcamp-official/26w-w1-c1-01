package com.wordbank.backend.activity;

import com.wordbank.backend.catalog.CatalogRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
class ActivityRepository {
    private final JdbcTemplate jdbc;

    enum Activity {
        BOOKMARK("user_bookmarks"), COMPLETED("user_term_progress");

        private final String table;
        Activity(String table) { this.table = table; }
    }

    List<String> list(Activity activity, long userId) {
        return jdbc.queryForList("""
                SELECT t.slug FROM %s a JOIN terms t ON a.term_id = t.id
                JOIN term_groups g ON t.term_group_id = g.id
                JOIN categories c ON g.category_id = c.id
                WHERE a.user_id = ? AND c.slug <> ? ORDER BY t.sort_order
                """.formatted(activity.table), String.class, userId, CatalogRepository.RETIRED_CATEGORY);
    }

    void add(Activity activity, long userId, long termId) {
        jdbc.update("INSERT INTO " + activity.table + " (user_id, term_id) VALUES (?, ?) " +
                "ON DUPLICATE KEY UPDATE term_id = term_id", userId, termId);
    }

    void unbookmark(long userId, long termId) {
        jdbc.update("DELETE FROM user_bookmarks WHERE user_id = ? AND term_id = ?", userId, termId);
    }

    void reset(long userId) {
        jdbc.update("DELETE FROM user_term_progress WHERE user_id = ?", userId);
    }
}
