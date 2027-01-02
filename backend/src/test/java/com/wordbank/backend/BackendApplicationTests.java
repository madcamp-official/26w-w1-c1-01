package com.wordbank.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class BackendApplicationTests {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;

    private final String account = UUID.randomUUID().toString();
    private final RequestPostProcessor alice = oauth2Login().attributes(a -> a.put("sub", account));
    private final RequestPostProcessor bob = oauth2Login().attributes(a -> a.put("sub", account + "-2"));
    private static final String ITEMS = """
            [{"termId":"button","promptText":"로그인 버튼"},{"termId":"glass","promptText":"유리 배경"}]
            """;
    private static final String PROMPT = """
            {"title":"로그인","content":"직접 쓴 본문","items":%s}
            """.formatted(ITEMS);

    @org.junit.jupiter.api.AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM users WHERE google_sub IN (?, ?)", account, account + "-2");
    }

    @Test
    void publicCatalogAndPrivateState() throws Exception {
        mvc.perform(get("/api/v1/categories")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[3].slug").value("game"))
                .andExpect(jsonPath("$[0].groups[0]").value("입력과 선택"));
        mvc.perform(get("/api/v1/terms")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(63))
                .andExpect(jsonPath("$[0].id").value("button"));
        for (String name : new String[]{"bookmarks", "progress", "prompts"}) {
            mvc.perform(get("/api/v1/" + name)).andExpect(status().isUnauthorized());
        }
        mvc.perform(put("/api/v1/progress/button").with(alice)).andExpect(status().isForbidden());
        mvc.perform(put("/api/v1/bookmarks/unknown").with(alice).with(csrf()))
                .andExpect(status().isNotFound());
    }

    @Test
    @Transactional
    void retiredCategoryPreservesSnapshotsButIsUnavailableForNewSelections() throws Exception {
        for (String path : new String[]{"bookmarks", "progress"}) {
            mvc.perform(put("/api/v1/" + path + "/button").with(alice).with(csrf()))
                    .andExpect(status().isNoContent());
        }
        var response = mvc.perform(post("/api/v1/prompts").with(alice).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(PROMPT))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        var url = "/api/v1/prompts/" + new ObjectMapper().readTree(response).get("id").asLong();

        // Simulate an existing database with a previously saved term in the retired category.
        jdbc.update("""
                INSERT INTO categories (slug, name, sort_order)
                SELECT 'code', '프로그래밍', 3 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug='code')
                """);
        jdbc.update("""
                INSERT INTO term_groups (category_id, name, sort_order)
                SELECT id, 'test', 99 FROM categories WHERE slug='code'
                """);
        jdbc.update("""
                UPDATE terms SET term_group_id = (
                    SELECT g.id FROM term_groups g JOIN categories c ON c.id=g.category_id
                    WHERE c.slug='code' AND g.sort_order=99
                ) WHERE slug='button'
                """);

        mvc.perform(get("/api/v1/categories")).andExpect(jsonPath("$[?(@.slug == 'code')]").isEmpty());
        mvc.perform(get("/api/v1/terms")).andExpect(jsonPath("$[?(@.id == 'button')]").isEmpty());
        for (String path : new String[]{"bookmarks", "progress"}) {
            mvc.perform(get("/api/v1/" + path).with(alice)).andExpect(content().json("[]"));
            mvc.perform(put("/api/v1/" + path + "/button").with(alice).with(csrf()))
                    .andExpect(status().isNotFound());
        }
        mvc.perform(put(url).with(alice).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(PROMPT))
                .andExpect(status().isOk());
        mvc.perform(get(url).with(alice)).andExpect(jsonPath("$.items[0].promptText").value("로그인 버튼"));
        mvc.perform(post("/api/v1/prompts").with(alice).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(PROMPT)).andExpect(status().isBadRequest());
    }

    @Test
    void swaggerAndOpenApiArePublicInDevelopment() throws Exception {
        mvc.perform(get("/v3/api-docs")).andExpect(status().isOk())
                .andExpect(jsonPath("$.info.title").value("wordbank"))
                .andExpect(jsonPath("$.info.version").value("v1"))
                .andExpect(jsonPath("$.components.securitySchemes.csrfToken.type").value("apiKey"))
                .andExpect(jsonPath("$.components.securitySchemes.csrfToken.in").value("header"))
                .andExpect(jsonPath("$.components.securitySchemes.csrfToken.name").value("X-XSRF-TOKEN"));
        mvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
    }

    @Test
    void independentActivityAndAccounts() throws Exception {
        for (int n = 0; n < 2; n++) {
            mvc.perform(put("/api/v1/bookmarks/button").with(alice).with(csrf()))
                    .andExpect(status().isNoContent());
            mvc.perform(put("/api/v1/progress/button").with(alice).with(csrf()))
                    .andExpect(status().isNoContent());
        }
        assertThat(jdbc.queryForObject("SELECT count(*) FROM users WHERE google_sub=?", Long.class, account))
                .isEqualTo(1);
        mvc.perform(get("/api/v1/bookmarks").with(bob)).andExpect(content().json("[]"));
        mvc.perform(get("/api/v1/progress").with(alice)).andExpect(content().json("[\"button\"]"));
        mvc.perform(delete("/api/v1/progress").with(alice).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/progress").with(alice)).andExpect(content().json("[]"));
        mvc.perform(get("/api/v1/bookmarks").with(alice)).andExpect(content().json("[\"button\"]"));
        mvc.perform(delete("/api/v1/bookmarks/button").with(alice).with(csrf()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/bookmarks").with(alice)).andExpect(content().json("[]"));
    }

    @Test
    void onlySignedInUsersCanSaveAndDraftStorageIsDisabled() throws Exception {
        mvc.perform(post("/api/v1/prompts").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(PROMPT)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/prompt-items").with(alice)).andExpect(status().isNotFound());
        mvc.perform(put("/api/v1/prompt-items").with(alice).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(PROMPT)).andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/prompts").with(alice).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(PROMPT.replace("glass", "button"))).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/prompts").with(alice)).andExpect(content().json("[]"));
    }

    @Test
    void namedPromptIsAnOrderedSnapshotOwnedByTheSignedInUser() throws Exception {
        String response = mvc.perform(post("/api/v1/prompts").with(alice).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(PROMPT))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long id = new ObjectMapper().readTree(response).get("id").asLong();
        var url = "/api/v1/prompts/" + id;
        mvc.perform(post("/api/v1/prompts").with(bob).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(PROMPT)).andExpect(status().isCreated());
        mvc.perform(get(url).with(bob)).andExpect(status().isNotFound());
        mvc.perform(put(url).with(bob).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(PROMPT))
                .andExpect(status().isNotFound());
        mvc.perform(delete(url).with(bob).with(csrf())).andExpect(status().isNotFound());
        mvc.perform(get(url).with(alice)).andExpect(jsonPath("$.items[0].termId").value("button"))
                .andExpect(jsonPath("$.items[1].termId").value("glass"))
                .andExpect(jsonPath("$.content").value("직접 쓴 본문"));
        mvc.perform(put(url).with(alice).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(PROMPT.replace("로그인","회원가입"))).andExpect(status().isOk());
        mvc.perform(put(url).with(alice).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(PROMPT.replace("glass","unknown"))).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/prompts").with(alice)).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("회원가입"));
        mvc.perform(delete(url).with(alice).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/prompts").with(alice)).andExpect(content().json("[]"));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM saved_prompt_items WHERE prompt_id=?", Long.class, id))
                .isZero();
    }
}
