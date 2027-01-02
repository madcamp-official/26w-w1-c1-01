package com.wordbank.backend.prompt;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@Tag(name = "프롬프트", description = "로그인 사용자의 프롬프트 생성 및 관리")
public class PromptController {
    private final UserService users;
    private final PromptService prompts;

    @GetMapping("/prompts")
    @Operation(summary = "프롬프트 목록 조회")
    @SecurityRequirement(name = "sessionAuth")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "프롬프트 목록 조회 성공"),
        @ApiResponse(responseCode = "401", description = "로그인 세션이 없음")
    })
    public List<PromptService.Summary> list(@AuthenticationPrincipal OAuth2User principal) {
        return prompts.list(users.idOf(principal));
    }

    @GetMapping("/prompts/{id}")
    @Operation(summary = "프롬프트 상세 조회")
    @SecurityRequirement(name = "sessionAuth")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "프롬프트 상세 조회 성공"),
        @ApiResponse(responseCode = "401", description = "로그인 세션이 없음"),
        @ApiResponse(responseCode = "404", description = "프롬프트를 찾을 수 없거나 소유자가 아님")
    })
    public PromptService.Detail detail(@AuthenticationPrincipal OAuth2User principal,
                                       @Parameter(description = "프롬프트 ID", example = "1") @PathVariable long id) {
        return prompts.detail(users.idOf(principal), id);
    }

    @PostMapping("/prompts")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "프롬프트 생성")
    @SecurityRequirement(name = "sessionAuth")
    @SecurityRequirement(name = "csrfToken")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "프롬프트 생성 성공"),
        @ApiResponse(responseCode = "400", description = "입력값 검증 실패 또는 존재하지 않는 용어"),
        @ApiResponse(responseCode = "401", description = "로그인 세션이 없음"),
        @ApiResponse(responseCode = "403", description = "CSRF 검증 실패")
    })
    public PromptService.Summary create(@AuthenticationPrincipal OAuth2User principal,
                                        @Valid @RequestBody PromptService.Input input) {
        return prompts.create(users.idOf(principal), input);
    }

    @PutMapping("/prompts/{id}")
    @Operation(summary = "프롬프트 수정")
    @SecurityRequirement(name = "sessionAuth")
    @SecurityRequirement(name = "csrfToken")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "프롬프트 수정 성공"),
        @ApiResponse(responseCode = "400", description = "입력값 검증 실패 또는 존재하지 않는 용어"),
        @ApiResponse(responseCode = "401", description = "로그인 세션이 없음"),
        @ApiResponse(responseCode = "403", description = "CSRF 검증 실패"),
        @ApiResponse(responseCode = "404", description = "프롬프트를 찾을 수 없거나 소유자가 아님")
    })
    public PromptService.Summary update(@AuthenticationPrincipal OAuth2User principal,
                                        @Parameter(description = "프롬프트 ID", example = "1") @PathVariable long id,
                                        @Valid @RequestBody PromptService.Input input) {
        return prompts.update(users.idOf(principal), id, input);
    }

    @DeleteMapping("/prompts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "프롬프트 삭제")
    @SecurityRequirement(name = "sessionAuth")
    @SecurityRequirement(name = "csrfToken")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "프롬프트 삭제 성공"),
        @ApiResponse(responseCode = "401", description = "로그인 세션이 없음"),
        @ApiResponse(responseCode = "403", description = "CSRF 검증 실패"),
        @ApiResponse(responseCode = "404", description = "프롬프트를 찾을 수 없거나 소유자가 아님")
    })
    public void delete(@AuthenticationPrincipal OAuth2User principal,
                       @Parameter(description = "프롬프트 ID", example = "1") @PathVariable long id) {
        prompts.delete(users.idOf(principal), id);
    }
}
