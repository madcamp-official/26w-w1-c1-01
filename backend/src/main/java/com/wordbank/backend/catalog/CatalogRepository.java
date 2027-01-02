package com.wordbank.backend.catalog;

import io.swagger.v3.oas.annotations.media.Schema;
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
    // Older databases retain these rows for saved prompts and past suggestions.
    public static final String RETIRED_CATEGORY = "code";
    private final JdbcTemplate jdbc;

    @Schema(description = "용어 카테고리")
    public record Category(
        @Schema(description = "카테고리 슬러그", example = "usability") String slug,
        @Schema(description = "카테고리 이름", example = "사용성") String name,
        @Schema(description = "카테고리 설명") String description,
        @Schema(description = "카테고리의 용어 그룹 목록", example = "[\"입력과 선택\"]") List<String> groups) {}

    @Schema(description = "용어 상세 정보")
    public record Term(
        @Schema(description = "용어 슬러그", example = "button") String id,
        @Schema(description = "카테고리 슬러그", example = "interaction") String page,
        @Schema(description = "카테고리 내 그룹 정렬 번호", example = "1") int group,
        @Schema(description = "한국어 용어", example = "버튼") String ko,
        @Schema(description = "영어 용어", example = "Button") String en,
        @Schema(description = "용어 설명") String desc,
        @Schema(description = "추가 키워드") String extra,
        @Schema(description = "검색 힌트") String cue,
        @Schema(description = "AI 요청 문구") String request,
        @Schema(description = "시각적 예시 포함 여부", example = "true") boolean visual,
        @Schema(description = "반영된 용어 건의자의 닉네임 목록") List<String> suggestedBy) {}

    public List<Category> categories() {
        Map<String, Category> pages = new LinkedHashMap<>();
        jdbc.query("""
                SELECT c.slug, c.name, c.description, g.name
                FROM categories c JOIN term_groups g ON g.category_id = c.id
                WHERE c.slug <> ?
                ORDER BY c.sort_order, c.id, g.sort_order
                """, rs -> {
            String slug = rs.getString(1);
            if (!pages.containsKey(slug)) {
                pages.put(slug, new Category(slug, rs.getString(2), rs.getString(3), new ArrayList<>()));
            }
            pages.get(slug).groups().add(rs.getString(4));
        }, RETIRED_CATEGORY);
        return List.copyOf(pages.values());
    }

    public List<Term> terms() {
        Map<Long, List<String>> credits = new LinkedHashMap<>();
        jdbc.query("""
                SELECT applied_term_id, nickname FROM suggestions WHERE applied_term_id IS NOT NULL
                GROUP BY applied_term_id, user_id, nickname
                ORDER BY MIN(applied_at), MIN(id)
                """, rs -> {
            credits.computeIfAbsent(rs.getLong(1), key -> new ArrayList<>()).add(rs.getString(2));
        });
        return jdbc.query("""
                SELECT t.slug, c.slug, g.sort_order, t.korean_name, t.english_name, t.description,
                       t.extra_keywords, t.search_cues, t.ai_request, t.is_visual_example, t.id
                FROM terms t JOIN term_groups g ON t.term_group_id = g.id
                JOIN categories c ON g.category_id = c.id
                WHERE c.slug <> ?
                ORDER BY t.sort_order, t.id
                """, (rs, row) -> new Term(rs.getString(1), rs.getString(2), rs.getInt(3),
                rs.getString(4), rs.getString(5), rs.getString(6), rs.getString(7),
                rs.getString(8), rs.getString(9), rs.getBoolean(10),
                credits.getOrDefault(rs.getLong(11), List.of())), RETIRED_CATEGORY);
    }

    public long termId(String slug) {
        return jdbc.queryForList("""
                SELECT t.id FROM terms t JOIN term_groups g ON t.term_group_id = g.id
                JOIN categories c ON g.category_id = c.id
                WHERE t.slug = ? AND c.slug <> ?
                """, Long.class, slug, RETIRED_CATEGORY)
                .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
