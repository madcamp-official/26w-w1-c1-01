package com.wordbank.backend.catalog;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;

@Repository
@RequiredArgsConstructor
public class CatalogRepository {
    private final JdbcTemplate jdbc;

    public record Category(String slug, String name, String description, List<String> groups) {}
    public record Term(String id, String page, int group, String ko, String en, String desc,
                       String extra, String cue, String request, boolean visual) {}

    public List<Category> categories() {
        Map<String, Category> pages = new LinkedHashMap<>();
        jdbc.query("""
                SELECT c.slug, c.name, c.description, g.name
                FROM categories c JOIN term_groups g ON g.category_id = c.id
                ORDER BY c.sort_order, c.id, g.sort_order
                """, rs -> {
            String slug = rs.getString(1);
            if (!pages.containsKey(slug)) {
                pages.put(slug, new Category(slug, rs.getString(2), rs.getString(3), new ArrayList<>()));
            }
            pages.get(slug).groups().add(rs.getString(4));
        });
        return List.copyOf(pages.values());
    }

    public List<Term> terms() {
        return jdbc.query("""
                SELECT t.slug, c.slug, g.sort_order, t.korean_name, t.english_name, t.description,
                       t.extra_keywords, t.search_cues, t.ai_request, t.is_visual_example
                FROM terms t JOIN term_groups g ON t.term_group_id = g.id
                JOIN categories c ON g.category_id = c.id
                ORDER BY t.sort_order, t.id
                """, (rs, row) -> new Term(rs.getString(1), rs.getString(2), rs.getInt(3),
                rs.getString(4), rs.getString(5), rs.getString(6), rs.getString(7),
                rs.getString(8), rs.getString(9), rs.getBoolean(10)));
    }

    public long termId(String slug) {
        return jdbc.queryForList("SELECT id FROM terms WHERE slug = ?", Long.class, slug)
                .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
