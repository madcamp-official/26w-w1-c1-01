package com.wordbank.backend;

import static org.hamcrest.Matchers.contains;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest(properties = "app.suggestion-admin-emails=dev@example.com, other@example.com")
@ActiveProfiles("test")
@AutoConfigureMockMvc
class SuggestionTests {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;

    private static final String BOARD = "/api/v1/suggestions";
    private static final String INPUT = """
            {"kind":"meaning","title":"  사진을 옆으로 넘기기  ","details":"손으로 밀어서 넘겨요.",
             "nickname":"  새싹  ","userId":12345,"votes":99,"termId":"button"}
            """;
    private static final String LINK = """
            {"termId":"carousel"}
            """;
    private final String id = UUID.randomUUID().toString();
    private final RequestPostProcessor author = oauth2Login().attributes(a -> a.put("sub", id));
    private final RequestPostProcessor voter = oauth2Login().attributes(a -> a.put("sub", id + "-2"));
    private final RequestPostProcessor admin = developer(true);

    private RequestPostProcessor developer(boolean verified) {
        return oauth2Login().attributes(a -> {
            a.put("sub", id + "-3");
            a.put("email", "dev@example.com");
            a.put("email_verified", verified);
        });
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM users WHERE google_sub IN (?, ?, ?)", id, id + "-2", id + "-3");
    }

    private int create(String input) throws Exception {
        var response = mvc.perform(post(BOARD).with(author).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(input))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.mine").value(true))
                .andExpect(jsonPath("$.views").value(0)).andExpect(jsonPath("$.votes").value(0))
                .andExpect(jsonPath("$.termId").doesNotExist()).andReturn().getResponse();
        return new ObjectMapper().readTree(response.getContentAsByteArray()).get("id").asInt();
    }

    @Test
    void timestampsStraddleMidnightInSeoul() throws Exception {
        int post = create(INPUT);
        String before = "2027-01-01T14:59:59Z";
        String after = "2027-01-01T15:00:00Z";
        try (var connection = jdbc.getDataSource().getConnection()) {
            if (connection.getMetaData().getDatabaseProductName().equals("MySQL")) {
                // Generate both instants in MySQL independently of JDBC and the JVM time zone.
                jdbc.update("UPDATE suggestions SET created_at = FROM_UNIXTIME(?), applied_at = FROM_UNIXTIME(?) WHERE id = ?",
                        java.time.Instant.parse(before).getEpochSecond(), java.time.Instant.parse(after).getEpochSecond(), post);
            } else {
                jdbc.update("UPDATE suggestions SET created_at = ?, applied_at = ? WHERE id = ?",
                        java.sql.Timestamp.from(java.time.Instant.parse(before)),
                        java.sql.Timestamp.from(java.time.Instant.parse(after)), post);
            }
        }
        mvc.perform(post(BOARD + "/" + post + "/views").with(csrf()))
                .andExpect(jsonPath("$.createdAt").value(before)).andExpect(jsonPath("$.appliedAt").value(after));
    }

    @Test
    void publicReadingAndValidatedWrites() throws Exception {
        mvc.perform(post(BOARD).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(INPUT))
                .andExpect(status().isUnauthorized());
        mvc.perform(post(BOARD).with(author).contentType(MediaType.APPLICATION_JSON).content(INPUT))
                .andExpect(status().isForbidden());
        for (String invalid : new String[]{INPUT.replace("새싹", ""), INPUT.replace("meaning", "invalid"),
                INPUT.replace("사진을 옆으로 넘기기", " "), INPUT.replace("새싹", "X".repeat(21))}) {
            mvc.perform(post(BOARD).with(author).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(invalid))
                    .andExpect(status().isBadRequest());
        }
        for (String query : new String[]{"?status=unknown", "?sort=invalid", "?page=-1"}) {
            mvc.perform(get(BOARD + query)).andExpect(status().isBadRequest());
        }

        int post = create(INPUT);
        mvc.perform(get(BOARD)).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].title").value("사진을 옆으로 넘기기"))
                .andExpect(jsonPath("$.items[0].nickname").value("새싹"))
                .andExpect(jsonPath("$.items[0].mine").value(false))
                .andExpect(jsonPath("$.items[0].userId").doesNotExist())
                .andExpect(jsonPath("$.nickname").value("")).andExpect(jsonPath("$.canApply").value(false));
        mvc.perform(get(BOARD).with(author)).andExpect(jsonPath("$.nickname").value("새싹"))
                .andExpect(jsonPath("$.items[0].views").value(0));
        mvc.perform(post(BOARD + "/" + post + "/views").with(csrf())).andExpect(status().isOk())
                .andExpect(jsonPath("$.views").value(1)).andExpect(jsonPath("$.mine").value(false));
        mvc.perform(post(BOARD + "/-1/views").with(csrf())).andExpect(status().isNotFound());
    }

    @Test
    void votesArePerAccountAndSortsAreIndependent() throws Exception {
        int popular = create(INPUT);
        int viewed = create(INPUT);
        int latest = create("""
                {"kind":"term","title":"툴팁","nickname":"파랑"}
                """);
        String vote = BOARD + "/" + popular + "/vote";
        mvc.perform(put(vote).with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(put(vote).with(author).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(put(vote).with(voter)).andExpect(status().isForbidden());
        for (int n = 0; n < 2; n++) {
            mvc.perform(put(vote).with(voter).with(csrf())).andExpect(status().isOk())
                    .andExpect(jsonPath("$.votes").value(1)).andExpect(jsonPath("$.voted").value(true));
        }
        mvc.perform(post(BOARD + "/" + viewed + "/views").with(csrf())).andExpect(status().isOk());
        mvc.perform(get(BOARD + "?sort=votes").with(voter))
                .andExpect(jsonPath("$.items[*].id", contains(popular, latest, viewed)))
                .andExpect(jsonPath("$.items[0].voted").value(true));
        mvc.perform(get(BOARD + "?sort=views"))
                .andExpect(jsonPath("$.items[*].id", contains(viewed, latest, popular)));
        mvc.perform(get(BOARD + "?sort=latest").with(author))
                .andExpect(jsonPath("$.items[*].id", contains(latest, viewed, popular)))
                .andExpect(jsonPath("$.items[2].voted").value(false));
        mvc.perform(put(vote).with(admin).with(csrf())).andExpect(jsonPath("$.votes").value(2));
        for (int n = 0; n < 2; n++) {
            mvc.perform(delete(vote).with(voter).with(csrf())).andExpect(jsonPath("$.votes").value(1))
                    .andExpect(jsonPath("$.voted").value(false));
        }
    }

    @Test
    void pagesUseTheSameOrderAndCounts() throws Exception {
        int first = create(INPUT);
        for (int i = 0; i < 15; i++) create(INPUT);
        mvc.perform(get(BOARD + "?sort=latest")).andExpect(jsonPath("$.items.length()").value(15))
                .andExpect(jsonPath("$.openCount").value(16));
        mvc.perform(get(BOARD + "?sort=latest&page=1")).andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(first)).andExpect(jsonPath("$.openCount").value(16));
    }

    @Test
    void reopeningOneOfTwoSuggestionsKeepsTheOtherCreditAndExistingVotes() throws Exception {
        int first = create(INPUT);
        int second = create(INPUT.replace("새싹", "구름"));
        mvc.perform(put(BOARD + "/" + first + "/vote").with(voter).with(csrf())).andExpect(status().isOk());
        for (int id : new int[]{first, second}) {
            mvc.perform(put(BOARD + "/" + id + "/application").with(admin).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON).content(LINK)).andExpect(status().isNoContent());
        }
        mvc.perform(get("/api/v1/terms"))
                .andExpect(jsonPath("$[?(@.id == 'carousel')].suggestedBy[*]", contains("새싹", "구름")));
        mvc.perform(delete(BOARD + "/" + first + "/application").with(admin).with(csrf()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/terms"))
                .andExpect(jsonPath("$[?(@.id == 'carousel')].suggestedBy[*]", contains("구름")));
        mvc.perform(get(BOARD).with(voter)).andExpect(jsonPath("$.items[0].voted").value(true))
                .andExpect(jsonPath("$.items[0].votes").value(1)).andExpect(jsonPath("$.appliedCount").value(1));
    }

    @Test
    void onlyVerifiedDevelopersCanLinkAndReopenSuggestions() throws Exception {
        int post = create(INPUT);
        String application = BOARD + "/" + post + "/application";
        mvc.perform(get(BOARD).with(admin)).andExpect(jsonPath("$.canApply").value(true));
        for (var denied : new RequestPostProcessor[]{author, voter, developer(false)}) {
            mvc.perform(put(application).with(denied).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                    .content(LINK)).andExpect(status().isForbidden());
        }
        mvc.perform(put(application).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(LINK.replace("carousel", "unknown"))).andExpect(status().isNotFound());
        mvc.perform(put(application).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(LINK)).andExpect(status().isNoContent());
        mvc.perform(put(application).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(LINK.replace("carousel", "button"))).andExpect(status().isConflict());
        mvc.perform(get(BOARD)).andExpect(jsonPath("$.openCount").value(0))
                .andExpect(jsonPath("$.appliedCount").value(1)).andExpect(jsonPath("$.items").isEmpty());
        mvc.perform(get(BOARD + "?status=applied"))
                .andExpect(jsonPath("$.items[0].termId").value("carousel"))
                .andExpect(jsonPath("$.items[0].appliedAt").isNotEmpty());
        mvc.perform(get("/api/v1/terms")).andExpect(jsonPath("$[?(@.id == 'carousel')].suggestedBy[0]",
                contains("새싹")));
        mvc.perform(put(BOARD + "/" + post + "/vote").with(voter).with(csrf()))
                .andExpect(status().isConflict());
        mvc.perform(delete(application).with(voter).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(delete(application).with(admin).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get(BOARD)).andExpect(jsonPath("$.items[0].id").value(post));
        mvc.perform(get("/api/v1/terms")).andExpect(jsonPath("$[?(@.id == 'carousel')].suggestedBy[0]").isEmpty());
    }
}
