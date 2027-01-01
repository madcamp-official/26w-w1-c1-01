package com.wordbank.backend.prompt;

import com.wordbank.backend.user.UserService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class PromptController {
    private final UserService users;
    private final PromptService prompts;

    @GetMapping("/prompt-items")
    public PromptService.Draft draft(@AuthenticationPrincipal OAuth2User principal) {
        return prompts.draft(users.idOf(principal));
    }

    @PutMapping("/prompt-items")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void replaceDraft(@AuthenticationPrincipal OAuth2User principal,
                             @Valid @RequestBody PromptService.Draft draft) {
        prompts.replaceDraft(users.idOf(principal), draft);
    }

    @GetMapping("/prompts")
    public List<PromptService.Summary> list(@AuthenticationPrincipal OAuth2User principal) {
        return prompts.list(users.idOf(principal));
    }

    @GetMapping("/prompts/{id}")
    public PromptService.Detail detail(@AuthenticationPrincipal OAuth2User principal,
                                       @PathVariable long id) {
        return prompts.detail(users.idOf(principal), id);
    }

    @PostMapping("/prompts")
    @ResponseStatus(HttpStatus.CREATED)
    public PromptService.Summary create(@AuthenticationPrincipal OAuth2User principal,
                                        @Valid @RequestBody PromptService.Input input) {
        return prompts.create(users.idOf(principal), input);
    }

    @PutMapping("/prompts/{id}")
    public PromptService.Summary update(@AuthenticationPrincipal OAuth2User principal,
                                        @PathVariable long id, @Valid @RequestBody PromptService.Input input) {
        return prompts.update(users.idOf(principal), id, input);
    }

    @DeleteMapping("/prompts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal OAuth2User principal, @PathVariable long id) {
        prompts.delete(users.idOf(principal), id);
    }
}
