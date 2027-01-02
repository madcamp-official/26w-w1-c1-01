package com.wordbank.backend.activity;

import static com.wordbank.backend.activity.ActivityRepository.Activity.BOOKMARK;
import static com.wordbank.backend.activity.ActivityRepository.Activity.COMPLETED;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@Tag(name = "북마크 및 학습 진도", description = "북마크와 학습 완료 상태 관리")
public class ActivityController {
    private final UserService users;
    private final ActivityRepository activity;
    private final CatalogRepository catalog;

    @GetMapping("/bookmarks")
    @Operation(summary = "북마크 목록 조회")
    @SecurityRequirement(name = "sessionAuth")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "북마크 목록 조회 성공"),
        @ApiResponse(responseCode = "401", description = "로그인 세션이 없음")
    })
    public List<String> bookmarks(@AuthenticationPrincipal OAuth2User principal) {
        return activity.list(BOOKMARK, users.idOf(principal));
    }

    @PutMapping("/bookmarks/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "북마크 추가")
    @SecurityRequirement(name = "sessionAuth")
    @SecurityRequirement(name = "csrfToken")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "북마크 추가 성공"),
        @ApiResponse(responseCode = "401", description = "로그인 세션이 없음"),
        @ApiResponse(responseCode = "403", description = "CSRF 검증 실패"),
        @ApiResponse(responseCode = "404", description = "용어를 찾을 수 없음")
    })
    public void bookmark(@AuthenticationPrincipal OAuth2User principal,
                         @Parameter(description = "용어 슬러그", example = "button") @PathVariable String slug) {
        activity.add(BOOKMARK, users.idOf(principal), catalog.termId(slug));
    }

    @DeleteMapping("/bookmarks/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "북마크 삭제")
    @SecurityRequirement(name = "sessionAuth")
    @SecurityRequirement(name = "csrfToken")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "북마크 삭제 성공"),
        @ApiResponse(responseCode = "401", description = "로그인 세션이 없음"),
        @ApiResponse(responseCode = "403", description = "CSRF 검증 실패")
    })
    public void unbookmark(@AuthenticationPrincipal OAuth2User principal,
                           @Parameter(description = "용어 슬러그", example = "button") @PathVariable String slug) {
        activity.unbookmark(users.idOf(principal), catalog.termId(slug));
    }

    @GetMapping("/progress")
    @Operation(summary = "학습 진도 목록 조회")
    @SecurityRequirement(name = "sessionAuth")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "학습 진도 목록 조회 성공"),
        @ApiResponse(responseCode = "401", description = "로그인 세션이 없음")
    })
    public List<String> progress(@AuthenticationPrincipal OAuth2User principal) {
        return activity.list(COMPLETED, users.idOf(principal));
    }

    @PutMapping("/progress/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "용어 학습 완료 처리")
    @SecurityRequirement(name = "sessionAuth")
    @SecurityRequirement(name = "csrfToken")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "학습 완료 처리 성공"),
        @ApiResponse(responseCode = "401", description = "로그인 세션이 없음"),
        @ApiResponse(responseCode = "403", description = "CSRF 검증 실패"),
        @ApiResponse(responseCode = "404", description = "용어를 찾을 수 없음")
    })
    public void complete(@AuthenticationPrincipal OAuth2User principal,
                         @Parameter(description = "용어 슬러그", example = "button") @PathVariable String slug) {
        activity.add(COMPLETED, users.idOf(principal), catalog.termId(slug));
    }

    @DeleteMapping("/progress")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "학습 진도 전체 초기화")
    @SecurityRequirement(name = "sessionAuth")
    @SecurityRequirement(name = "csrfToken")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "학습 진도 초기화 성공"),
        @ApiResponse(responseCode = "401", description = "로그인 세션이 없음"),
        @ApiResponse(responseCode = "403", description = "CSRF 검증 실패")
    })
    public void reset(@AuthenticationPrincipal OAuth2User principal) {
        activity.reset(users.idOf(principal));
    }
}
