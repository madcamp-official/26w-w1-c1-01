package com.wordbank.backend.user;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@Tag(name = "인증 및 회원", description = "Google OAuth2 세션, 로그인 사용자 정보 및 CSRF 토큰")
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
    @Operation(summary = "현재 로그인 사용자 조회")
    @SecurityRequirement(name = "sessionAuth")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "사용자 정보 조회 성공"),
        @ApiResponse(responseCode = "401", description = "로그인 세션이 없거나 만료됨")
    })
    public ResponseEntity<UserInfo> me(
            @AuthenticationPrincipal OAuth2User principal) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }

        Map<String, Object> attributes = principal.getAttributes();
        long userId = users.idOf(principal);

        return ResponseEntity.ok(new UserInfo(
                userId,
                profiles.unread(userId),
                profiles.nickname(userId),
                String.valueOf(attributes.getOrDefault("name", "")),
                String.valueOf(attributes.getOrDefault("email", "")),
                String.valueOf(attributes.getOrDefault("picture", ""))));
    }

    @GetMapping("/auth/csrf")
    @Operation(summary = "CSRF 토큰 발급", description = "쓰기 요청에 사용할 CSRF 헤더 이름과 토큰을 조회합니다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "CSRF 토큰 발급 성공")
    })
    public CsrfInfo csrf(CsrfToken csrfToken) {
        return new CsrfInfo(csrfToken.getHeaderName(), csrfToken.getToken());
    }

    @Schema(description = "로그인 사용자 정보")
    public record UserInfo(
        @Schema(description = "계정 ID") long accountId,
        @Schema(description = "읽지 않은 건의 알림 수") long unreadSuggestions,
        @Schema(description = "건의 기본 닉네임") String suggestionNickname,
        @Schema(description = "Google 표시 이름", example = "홍길동") String name,
        @Schema(description = "Google 이메일", example = "user@example.com") String email,
        @Schema(description = "프로필 이미지 URL") String picture) {}

    @Schema(description = "CSRF 토큰 정보")
    public record CsrfInfo(
        @Schema(description = "CSRF 요청 헤더 이름", example = "X-XSRF-TOKEN") String headerName,
        @Schema(description = "CSRF 토큰 값", example = "generated-csrf-token") String token) {}
}
