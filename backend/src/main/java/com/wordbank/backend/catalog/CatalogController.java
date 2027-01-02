package com.wordbank.backend.catalog;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "용어", description = "용어 카테고리와 용어 목록 조회")
public class CatalogController {
    private final CatalogRepository catalog;

    @GetMapping("/categories")
    @Operation(summary = "카테고리 목록 조회", description = "카테고리 및 용어 그룹 목록을 인증 없이 조회합니다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "카테고리 목록 조회 성공"),
        @ApiResponse(responseCode = "500", description = "카탈로그 데이터 조회 실패")
    })
    public List<CatalogRepository.Category> categories() {
        return catalog.categories();
    }

    @GetMapping("/terms")
    @Operation(summary = "용어 목록 조회", description = "전체 용어 목록을 인증 없이 조회합니다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "용어 목록 조회 성공"),
        @ApiResponse(responseCode = "500", description = "카탈로그 데이터 조회 실패")
    })
    public List<CatalogRepository.Term> terms() {
        return catalog.terms();
    }
}
