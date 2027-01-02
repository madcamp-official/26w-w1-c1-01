package com.wordbank.backend.prompt;

import io.swagger.v3.oas.annotations.media.Schema;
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

    @Schema(description = "프롬프트 용어 항목")
    public record Item(
        @NotBlank @Size(max = 64)
        @Schema(description = "용어 슬러그", example = "button", requiredMode = Schema.RequiredMode.REQUIRED) String termId,
        @NotBlank @Size(max = 16000)
        @Schema(description = "용어 프롬프트 본문", example = "로그인 버튼의 역할을 설명해 주세요.", requiredMode = Schema.RequiredMode.REQUIRED) String promptText) {}

    @Schema(description = "프롬프트 생성 및 수정 요청")
    public record Input(
        @NotBlank @Size(max = 200)
        @Schema(description = "프롬프트 제목", example = "로그인 화면 용어 정리", requiredMode = Schema.RequiredMode.REQUIRED) String title,
        @NotBlank @Size(max = 4000000)
        @Schema(description = "프롬프트 전체 본문", example = "로그인 화면 용어를 정리한 본문입니다.", requiredMode = Schema.RequiredMode.REQUIRED) String content,
        @NotEmpty
        @Schema(description = "프롬프트 항목 목록", requiredMode = Schema.RequiredMode.REQUIRED) List<@NotNull @Valid Item> items) {}

    @Schema(description = "프롬프트 요약 응답")
    public record Summary(
        @Schema(description = "프롬프트 ID", example = "1") long id,
        @Schema(description = "프롬프트 제목", example = "로그인 화면 용어 정리") String title) {}

    @Schema(description = "프롬프트 상세 응답")
    public record Detail(
        @Schema(description = "프롬프트 ID", example = "1") long id,
        @Schema(description = "프롬프트 제목", example = "로그인 화면 용어 정리") String title,
        @Schema(description = "프롬프트 전체 본문", example = "로그인 화면 용어를 정리한 본문입니다.") String content,
        @Schema(description = "프롬프트 항목 목록") List<Item> items) {}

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
