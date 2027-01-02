package com.wordbank.backend.suggestion;

import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.hibernate.validator.constraints.CodePointLength;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class SuggestionProfile {
    private final JdbcTemplate jdbc;

    public record Nickname(@NotBlank @CodePointLength(max = 20) String nickname) {
        public Nickname {
            nickname = clean(nickname);
        }
    }

    static String clean(String value) {
        if (value == null) return "";
        return value.replaceAll("(?U)^[\\s\\p{Cf}]+|[\\s\\p{Cf}]+$", "");
    }

    public String nickname(long userId) {
        return jdbc.queryForObject("""
                SELECT COALESCE(
                    (SELECT nickname FROM suggestion_profiles WHERE user_id = ?),
                    (SELECT nickname FROM suggestions WHERE user_id = ? ORDER BY id DESC LIMIT 1), '')
                """, String.class, userId, userId);
    }

    public long unread(long userId) {
        return jdbc.queryForObject("""
                SELECT COUNT(*) FROM suggestion_notifications n
                JOIN suggestions s ON s.id = n.suggestion_id WHERE s.user_id = ?
                """, Long.class, userId);
    }

    public void save(long userId, Nickname input) {
        jdbc.update("""
                INSERT INTO suggestion_profiles (user_id, nickname) VALUES (?, ?)
                ON DUPLICATE KEY UPDATE nickname = ?
                """, userId, input.nickname(), input.nickname());
    }
}
