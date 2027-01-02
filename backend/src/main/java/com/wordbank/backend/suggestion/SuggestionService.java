package com.wordbank.backend.suggestion;

import static com.wordbank.backend.suggestion.SuggestionProfile.clean;

import com.wordbank.backend.catalog.CatalogRepository;
import org.hibernate.validator.constraints.CodePointLength;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class SuggestionService {
    private static final int PAGE_SIZE = 15;
    private final JdbcTemplate jdbc;
    private final NamedParameterJdbcTemplate queries;
    private final CatalogRepository catalog;
    private final SuggestionProfile profiles;
    private final List<String> admins;

    public SuggestionService(JdbcTemplate jdbc, CatalogRepository catalog, SuggestionProfile profiles,
                             @Value("${app.suggestion-admin-emails}") String adminEmails) {
        this.jdbc = jdbc;
        this.queries = new NamedParameterJdbcTemplate(jdbc);
        this.catalog = catalog;
        this.profiles = profiles;
        this.admins = Arrays.stream(adminEmails.split(",")).map(String::strip)
                .filter(email -> !email.isEmpty()).toList();
    }

    public record Input(@NotBlank @CodePointLength(max = 20) String nickname,
                        @NotBlank @Pattern(regexp = "term|meaning") String kind,
                        @NotBlank @Size(max = 100) String title,
                        @Size(max = 2000) String details, UUID requestId) {
        public Input {
            nickname = clean(nickname);
            title = clean(title);
            details = clean(details);
        }
    }

    public record Application(@NotBlank @Size(max = 64) String termId) {}
    public record Entry(long id, String nickname, String kind, String title, String details,
                        Instant createdAt, long views, long votes, boolean mine, boolean voted,
                        String termId, String termName, Instant appliedAt, long revision, boolean unread) {}
    public record Board(List<Entry> items, long openCount, long appliedCount, int pageSize,
                        boolean canApply, String nickname) {}

    private static final String SELECT_ENTRY = """
            SELECT s.id, s.nickname, s.kind, s.title, %s AS details, s.created_at, s.view_count,
                   s.user_id = :viewer AND n.suggestion_id IS NOT NULL AS unread,
                   s.user_id = :viewer AS mine, t.slug, t.korean_name, s.applied_at, COALESCE(r.revision, 0) AS revision,
                   (SELECT COUNT(*) FROM suggestion_votes v WHERE v.suggestion_id = s.id) AS vote_count,
                   EXISTS (SELECT 1 FROM suggestion_votes v WHERE v.suggestion_id = s.id AND v.user_id = :viewer) AS voted
            """;
    private static final String FROM = """
             FROM suggestions s LEFT JOIN terms t ON s.applied_term_id = t.id
             LEFT JOIN suggestion_notifications n ON n.suggestion_id = s.id
             LEFT JOIN suggestion_revisions r ON r.suggestion_id = s.id
            """;
    private static final RowMapper<Entry> ENTRY = (rs, row) -> {
        var applied = rs.getTimestamp("applied_at");
        return new Entry(rs.getLong("id"), rs.getString("nickname"), rs.getString("kind"),
                rs.getString("title"), rs.getString("details"), rs.getTimestamp("created_at").toInstant(),
                rs.getLong("view_count"), rs.getLong("vote_count"), rs.getBoolean("mine"),
                rs.getBoolean("voted"), rs.getString("slug"), rs.getString("korean_name"),
                applied == null ? null : applied.toInstant(), rs.getLong("revision"), rs.getBoolean("unread"));
    };

    private boolean canApply(OAuth2User principal) {
        if (principal == null || !Boolean.TRUE.equals(principal.getAttribute("email_verified"))) return false;
        String email = principal.getAttribute("email");
        return admins.stream().anyMatch(admin -> admin.equalsIgnoreCase(email));
    }

    @Transactional(readOnly = true)
    public Board list(Long viewer, OAuth2User principal, String status, String sort, int page,
                      String query, boolean mine, List<Long> deferredVotes) {
        String filter = switch (status) {
            case "open" -> "IS NULL";
            case "applied" -> "IS NOT NULL";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        };
        String order = switch (sort) {
            case "votes" -> "vote_count DESC, ";
            case "views" -> "s.view_count DESC, ";
            case "latest" -> "";
            case "applied" -> {
                if (!status.equals("applied")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                yield "s.applied_at DESC, ";
            }
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        };
        if (page < 0 || query.length() > 120) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if (mine && viewer == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);

        String where = FROM + " WHERE 1=1";
        if (mine) where += " AND s.user_id = :viewer";
        if (!query.isBlank()) where += """
                 AND (LOCATE(LOWER(:q), LOWER(s.title)) > 0 OR LOCATE(LOWER(:q), LOWER(s.details)) > 0
                   OR LOCATE(LOWER(:q), LOWER(s.nickname)) > 0 OR LOCATE(LOWER(:q), LOWER(t.korean_name)) > 0
                   OR LOCATE(LOWER(:q), LOWER(t.english_name)) > 0)
                """;
        var params = new MapSqlParameterSource("viewer", viewer).addValue("q", query.strip())
                .addValue("limit", PAGE_SIZE).addValue("offset", (long) page * PAGE_SIZE);
        String rows = SELECT_ENTRY.formatted("NULL") + where + " AND s.applied_term_id " + filter;
        // Keep this reader's changes out of the ordering across pages. The displayed counts stay live.
        if (viewer != null && sort.equals("votes") && status.equals("open") && !deferredVotes.isEmpty()) {
            params.addValue("deferred", deferredVotes);
            rows = "SELECT * FROM (" + rows + ") s";
            order = """
                    vote_count + CASE WHEN s.id IN (:deferred)
                        THEN CASE WHEN voted THEN -1 ELSE 1 END ELSE 0 END DESC,
                    """;
        }
        var items = queries.query(rows + " ORDER BY " + order
                + "s.created_at DESC, s.id DESC LIMIT :limit OFFSET :offset", params, ENTRY);
        String nickname = viewer == null ? "" : profiles.nickname(viewer);
        return queries.queryForObject("SELECT COUNT(*) - COUNT(s.applied_term_id), COUNT(s.applied_term_id)"
                + where, params, (rs, row) -> new Board(items, rs.getLong(1), rs.getLong(2), PAGE_SIZE,
                canApply(principal), nickname));
    }

    @Transactional
    public Entry create(long userId, Input input) {
        // Serialize retries per author, including concurrent first submissions of the same request.
        if (input.requestId() != null) {
            jdbc.queryForObject("SELECT id FROM users WHERE id = ? FOR UPDATE", Long.class, userId);
            var previous = jdbc.queryForList("""
                    SELECT suggestion_id FROM suggestion_requests WHERE user_id = ? AND request_id = ?
                    """, Long.class, userId, input.requestId().toString());
            if (!previous.isEmpty()) {
                Long existingId = previous.get(0);
                if (existingId == null) throw new ResponseStatusException(HttpStatus.CONFLICT);
                var existing = entry(existingId, userId);
                if (!existing.kind().equals(input.kind()) || !existing.title().equals(input.title())
                        || !existing.nickname().equals(input.nickname())
                        || !existing.details().equals(input.details())) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT);
                }
                return existing;
            }
        }
        var key = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO suggestions (user_id, nickname, kind, title, details) VALUES (?, ?, ?, ?, ?)
                    """, new String[]{"id"});
            statement.setLong(1, userId);
            statement.setString(2, input.nickname());
            statement.setString(3, input.kind());
            statement.setString(4, input.title());
            statement.setString(5, input.details());
            return statement;
        }, key);
        long id = key.getKey().longValue();
        if (input.requestId() != null) {
            jdbc.update("INSERT INTO suggestion_requests (user_id, request_id, suggestion_id) VALUES (?, ?, ?)",
                    userId, input.requestId().toString(), id);
        }
        return entry(id, userId);
    }

    public Entry entry(long id, Long viewer) {
        return queries.query(SELECT_ENTRY.formatted("s.details") + FROM + " WHERE s.id = :id",
                new MapSqlParameterSource("viewer", viewer).addValue("id", id), ENTRY).stream()
                .findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @Transactional
    public Entry view(long id, Long viewer) {
        jdbc.update("UPDATE suggestions SET view_count = view_count + 1 WHERE id = ?", id);
        if (viewer != null) {
            jdbc.update("""
                    DELETE FROM suggestion_notifications WHERE suggestion_id = ?
                    AND EXISTS (SELECT 1 FROM suggestions WHERE id = ? AND user_id = ?)
                    """, id, id, viewer);
        }
        return entry(id, viewer);
    }

    // 추천과 반영이 동시에 들어와도 반영이 끝난 글의 추천 수는 바뀌지 않는다.
    private void lock(long id) {
        if (jdbc.queryForList("SELECT id FROM suggestions WHERE id = ? FOR UPDATE", Long.class, id).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    @Transactional
    public Entry vote(long id, long userId, boolean recommend) {
        lock(id);
        var suggestion = entry(id, userId);
        if (suggestion.mine()) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if (suggestion.termId() != null) throw new ResponseStatusException(HttpStatus.CONFLICT);
        if (suggestion.voted() == recommend) return suggestion;
        if (recommend) {
            jdbc.update("INSERT INTO suggestion_votes (suggestion_id, user_id) VALUES (?, ?)", id, userId);
        } else {
            jdbc.update("DELETE FROM suggestion_votes WHERE suggestion_id = ? AND user_id = ?", id, userId);
        }
        return entry(id, userId);
    }

    private void advance(Entry item, Long expected) {
        if (expected == null || expected != item.revision()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        if (item.revision() == 0) {
            jdbc.update("INSERT INTO suggestion_revisions (suggestion_id, revision) VALUES (?, 1)", item.id());
        } else {
            jdbc.update("UPDATE suggestion_revisions SET revision = revision + 1 WHERE suggestion_id = ?", item.id());
        }
    }

    private Entry editable(long id, long userId, long revision) {
        lock(id);
        var current = entry(id, userId);
        if (!current.mine()) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if (current.termId() != null || current.revision() != revision) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        return current;
    }

    @Transactional
    public Entry edit(long id, long userId, long revision, Input input) {
        var current = editable(id, userId, revision);
        advance(current, revision);
        jdbc.update("UPDATE suggestions SET nickname = ?, kind = ?, title = ?, details = ? WHERE id = ?",
                input.nickname(), input.kind(), input.title(), input.details(), id);
        return entry(id, userId);
    }

    @Transactional
    public void withdraw(long id, long userId, long revision) {
        editable(id, userId, revision);
        jdbc.update("DELETE FROM suggestions WHERE id = ?", id);
    }

    @Transactional
    public void apply(long id, OAuth2User principal, String termId, Long revision) {
        if (!canApply(principal)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        lock(id);
        var current = entry(id, null);
        if (termId != null && termId.equals(current.termId())) return;
        if ((termId == null) == (current.termId() == null)) throw new ResponseStatusException(HttpStatus.CONFLICT);
        advance(current, revision);
        if (termId == null) {
            jdbc.update("DELETE FROM suggestion_notifications WHERE suggestion_id = ?", id);
            jdbc.update("UPDATE suggestions SET applied_term_id = NULL, applied_at = NULL WHERE id = ?", id);
        } else {
            jdbc.update("UPDATE suggestions SET applied_term_id = ?, applied_at = CURRENT_TIMESTAMP(6) WHERE id = ?",
                    catalog.termId(termId), id);
            jdbc.update("INSERT INTO suggestion_notifications (suggestion_id) VALUES (?)", id);
        }
    }
}
