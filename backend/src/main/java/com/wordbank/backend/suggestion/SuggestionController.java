package com.wordbank.backend.suggestion;

import com.wordbank.backend.user.UserService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/suggestions")
@RequiredArgsConstructor
public class SuggestionController {
    private final SuggestionService suggestions;
    private final UserService users;

    @GetMapping
    public SuggestionService.Board list(@AuthenticationPrincipal OAuth2User principal,
                                         @RequestParam(defaultValue = "open") String status,
                                         @RequestParam(defaultValue = "votes") String sort,
                                         @RequestParam(defaultValue = "0") int page,
                                         @RequestParam(defaultValue = "") String q,
                                         @RequestParam(defaultValue = "false") boolean mine,
                                         @RequestParam(defaultValue = "") List<Long> deferredVotes) {
        return suggestions.list(principal == null ? null : users.idOf(principal), principal,
                status, sort, page, q, mine, deferredVotes);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SuggestionService.Entry create(@AuthenticationPrincipal OAuth2User principal,
                                          @Valid @RequestBody SuggestionService.Input input) {
        return suggestions.create(users.idOf(principal), input);
    }

    @PutMapping("/{id}")
    public SuggestionService.Entry edit(@AuthenticationPrincipal OAuth2User principal, @PathVariable long id,
                                        @RequestParam long revision, @Valid @RequestBody SuggestionService.Input input) {
        return suggestions.edit(id, users.idOf(principal), revision, input);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdraw(@AuthenticationPrincipal OAuth2User principal, @PathVariable long id, @RequestParam long revision) {
        suggestions.withdraw(id, users.idOf(principal), revision);
    }

    @GetMapping("/{id}")
    public SuggestionService.Entry detail(@AuthenticationPrincipal OAuth2User principal, @PathVariable long id) {
        return suggestions.entry(id, principal == null ? null : users.idOf(principal));
    }

    @PostMapping("/{id}/views")
    public SuggestionService.Entry view(@AuthenticationPrincipal OAuth2User principal, @PathVariable long id) {
        return suggestions.view(id, principal == null ? null : users.idOf(principal));
    }

    @PutMapping("/{id}/vote")
    public SuggestionService.Entry vote(@AuthenticationPrincipal OAuth2User principal, @PathVariable long id) {
        return suggestions.vote(id, users.idOf(principal), true);
    }

    @DeleteMapping("/{id}/vote")
    public SuggestionService.Entry unvote(@AuthenticationPrincipal OAuth2User principal, @PathVariable long id) {
        return suggestions.vote(id, users.idOf(principal), false);
    }

    @PutMapping("/{id}/application")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void apply(@AuthenticationPrincipal OAuth2User principal, @PathVariable long id,
                      @RequestParam(defaultValue = "0") long revision,
                      @Valid @RequestBody SuggestionService.Application input) {
        suggestions.apply(id, principal, input.termId(), revision);
    }

    @DeleteMapping("/{id}/application")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reopen(@AuthenticationPrincipal OAuth2User principal, @PathVariable long id,
                       @RequestParam(required = false) Long revision) {
        suggestions.apply(id, principal, null, revision);
    }
}
