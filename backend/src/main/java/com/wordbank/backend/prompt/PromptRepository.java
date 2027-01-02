package com.wordbank.backend.prompt;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface PromptRepository extends JpaRepository<SavedPrompt, Long> {
    List<PromptService.Summary> findByUserIdOrderByIdDesc(long userId);
    Optional<SavedPrompt> findByIdAndUserId(long id, long userId);
}
