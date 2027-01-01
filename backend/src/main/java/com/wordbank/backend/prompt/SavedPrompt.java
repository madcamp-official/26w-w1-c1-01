package com.wordbank.backend.prompt;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "saved_prompts")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class SavedPrompt {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private long userId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "mediumtext")
    private String content;

    SavedPrompt(long userId, String title, String content) {
        this.userId = userId;
        edit(title, content);
    }

    void edit(String title, String content) {
        this.title = title.strip();
        this.content = content;
    }
}
