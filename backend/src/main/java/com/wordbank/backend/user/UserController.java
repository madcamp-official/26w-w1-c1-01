package com.wordbank.backend.user;

import com.wordbank.backend.suggestion.SuggestionProfile;
import jakarta.validation.Valid;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class UserController {
    private final UserService users;
    private final SuggestionProfile profiles;

    @GetMapping("/users/me/suggestion-notifications")
    public long notifications(@AuthenticationPrincipal OAuth2User principal) {
        return profiles.unread(users.idOf(principal));
    }

    @PutMapping("/users/me/suggestion-nickname")
    public SuggestionProfile.Nickname updateNickname(@AuthenticationPrincipal OAuth2User principal,
                                                     @Valid @RequestBody SuggestionProfile.Nickname input) {
        profiles.save(users.idOf(principal), input);
        return input;
    }

    @GetMapping("/users/me")
    public ResponseEntity<Map<String, Object>> me(
            @AuthenticationPrincipal OAuth2User principal) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }

        Map<String, Object> attributes = principal.getAttributes();
        long userId = users.idOf(principal);
        return ResponseEntity.ok(Map.of(
                "accountId", userId,
                "unreadSuggestions", profiles.unread(userId),
                "suggestionNickname", profiles.nickname(userId),
                "name", String.valueOf(attributes.getOrDefault("name", "")),
                "email", String.valueOf(attributes.getOrDefault("email", "")),
                "picture", String.valueOf(attributes.getOrDefault("picture", ""))));
    }

    @GetMapping("/auth/csrf")
    public Map<String, String> csrf(CsrfToken csrfToken) {
        return Map.of(
                "headerName", csrfToken.getHeaderName(),
                "token", csrfToken.getToken());
    }
}
