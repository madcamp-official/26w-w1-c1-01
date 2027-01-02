package com.wordbank.backend.activity;

import static com.wordbank.backend.activity.ActivityRepository.Activity.BOOKMARK;
import static com.wordbank.backend.activity.ActivityRepository.Activity.COMPLETED;

import com.wordbank.backend.catalog.CatalogRepository;
import com.wordbank.backend.user.UserService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class ActivityController {
    private final UserService users;
    private final ActivityRepository activity;
    private final CatalogRepository catalog;

    @GetMapping("/bookmarks")
    public List<String> bookmarks(@AuthenticationPrincipal OAuth2User principal) {
        return activity.list(BOOKMARK, users.idOf(principal));
    }

    @PutMapping("/bookmarks/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void bookmark(@AuthenticationPrincipal OAuth2User principal, @PathVariable String slug) {
        activity.add(BOOKMARK, users.idOf(principal), catalog.termId(slug));
    }

    @DeleteMapping("/bookmarks/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unbookmark(@AuthenticationPrincipal OAuth2User principal, @PathVariable String slug) {
        activity.unbookmark(users.idOf(principal), catalog.termId(slug));
    }

    @GetMapping("/progress")
    public List<String> progress(@AuthenticationPrincipal OAuth2User principal) {
        return activity.list(COMPLETED, users.idOf(principal));
    }

    @PutMapping("/progress/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void complete(@AuthenticationPrincipal OAuth2User principal, @PathVariable String slug) {
        activity.add(COMPLETED, users.idOf(principal), catalog.termId(slug));
    }

    @DeleteMapping("/progress")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset(@AuthenticationPrincipal OAuth2User principal) {
        activity.reset(users.idOf(principal));
    }
}
