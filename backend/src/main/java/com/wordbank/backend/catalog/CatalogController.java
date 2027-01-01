package com.wordbank.backend.catalog;

import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class CatalogController {
    private final CatalogRepository catalog;

    @GetMapping("/categories")
    public List<CatalogRepository.Category> categories() {
        return catalog.categories();
    }

    @GetMapping("/terms")
    public List<CatalogRepository.Term> terms() {
        return catalog.terms();
    }
}
