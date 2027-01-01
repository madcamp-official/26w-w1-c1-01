package com.wordbank.backend.prompt;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PromptService {
    private final PromptRepository prompts;
    private final PromptItemRepository items;

    public record Item(@NotBlank @Size(max = 64) String termId,
                       @NotBlank @Size(max = 16000) String promptText) {}
    public record Input(@NotBlank @Size(max = 200) String title,
                        @NotBlank @Size(max = 4000000) String content,
                        @NotEmpty List<@NotNull @Valid Item> items) {}
    public record Summary(long id, String title) {}
    public record Detail(long id, String title, String content, List<Item> items) {}

    public List<Summary> list(long userId) {
        return prompts.findByUserIdOrderByIdDesc(userId);
    }

    private SavedPrompt owned(long userId, long id) {
        return prompts.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    public Detail detail(long userId, long id) {
        var prompt = owned(userId, id);
        return new Detail(id, prompt.getTitle(), prompt.getContent(), items.list(id));
    }

    @Transactional
    public Summary create(long userId, Input input) {
        var prompt = prompts.save(new SavedPrompt(userId, input.title(), input.content()));
        items.replace(prompt.getId(), input.items());
        return new Summary(prompt.getId(), prompt.getTitle());
    }

    @Transactional
    public Summary update(long userId, long id, Input input) {
        items.lockUser(userId);
        var prompt = owned(userId, id);
        prompt.edit(input.title(), input.content());
        items.replace(id, input.items());
        return new Summary(id, prompt.getTitle());
    }

    @Transactional
    public void delete(long userId, long id) {
        items.lockUser(userId);
        prompts.delete(owned(userId, id));
    }
}
