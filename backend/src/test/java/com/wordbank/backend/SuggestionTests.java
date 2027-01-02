package com.wordbank.backend;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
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

    // Keep the board and its counts scoped to this test even when the DB already has posts.
    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder board(String... params) {
        var request = get(BOARD).param("q", id);
        for (int i = 0; i < params.length; i += 2) request.param(params[i], params[i + 1]);
        return request;
    }

    private int create(String input) throws Exception {
        var json = (tools.jackson.databind.node.ObjectNode) new ObjectMapper().readTree(input);
        json.put("details", json.path("details").asString("") + id);
        var response = mvc.perform(post(BOARD).with(author).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(json.toString()))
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
        mvc.perform(board()).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].title").value("사진을 옆으로 넘기기"))
                .andExpect(jsonPath("$.items[0].nickname").value("새싹"))
                .andExpect(jsonPath("$.items[0].mine").value(false))
                .andExpect(jsonPath("$.items[0].userId").doesNotExist())
                .andExpect(jsonPath("$.nickname").value("")).andExpect(jsonPath("$.canApply").value(false));
        mvc.perform(board().with(author)).andExpect(jsonPath("$.nickname").value("새싹"))
                .andExpect(jsonPath("$.items[0].views").value(0));
        mvc.perform(post(BOARD + "/" + post + "/views").with(csrf())).andExpect(status().isOk())
                .andExpect(jsonPath("$.views").value(1)).andExpect(jsonPath("$.mine").value(false));
        mvc.perform(post(BOARD + "/-1/views").with(csrf())).andExpect(status().isNotFound());
    }

    @Test
    void defaultNicknameIsPrivateAndOldCreditsKeepTheirPublicSignature() throws Exception {
        int post = create(INPUT);
        String url = "/api/v1/users/me/suggestion-nickname";
        String name = "🍀".repeat(20);
        for (String invalid : new String[]{"\u00A0", "\u200B", name + "X"}) {
            mvc.perform(put(url).with(author).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"nickname\":\"" + invalid + "\"}")).andExpect(status().isBadRequest());
            mvc.perform(post(BOARD).with(author).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                    .content(INPUT.replace("새싹", invalid))).andExpect(status().isBadRequest());
        }
        for (String valid : new String[]{"구름", name}) {
            mvc.perform(put(url).with(author).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"nickname\":\"" + valid + "\"}")).andExpect(status().isOk());
        }
        mvc.perform(get("/api/v1/users/me").with(author)).andExpect(jsonPath("$.suggestionNickname").value(name));
        mvc.perform(board().with(voter)).andExpect(jsonPath("$.nickname").value(""));
        mvc.perform(board().with(author)).andExpect(jsonPath("$.nickname").value(name));
        mvc.perform(get(BOARD + "/" + post)).andExpect(jsonPath("$.nickname").value("새싹"));
        create(INPUT.replace("새싹", name));
    }

    @Test
    void retriesAreScopedToOneAuthorAndOneSubmission() throws Exception {
        String input = INPUT.replace("12345", "12345, \"requestId\":\"" + id + "\"");
        int post = create(input);
        org.junit.jupiter.api.Assertions.assertEquals(post, create(input));
        mvc.perform(board()).andExpect(jsonPath("$.openCount").value(1));
        mvc.perform(post(BOARD).with(author).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(input))
                .andExpect(status().isConflict());
        mvc.perform(post(BOARD).with(voter).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(input))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.id", not(post)));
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
        mvc.perform(board("sort", "votes").with(voter))
                .andExpect(jsonPath("$.items[*].id", contains(popular, latest, viewed)))
                .andExpect(jsonPath("$.items[0].voted").value(true));
        mvc.perform(board("sort", "views"))
                .andExpect(jsonPath("$.items[*].id", contains(viewed, latest, popular)));
        mvc.perform(board("sort", "latest").with(author))
                .andExpect(jsonPath("$.items[*].id", contains(latest, viewed, popular)))
                .andExpect(jsonPath("$.items[2].voted").value(false));
        mvc.perform(put(vote).with(admin).with(csrf())).andExpect(jsonPath("$.votes").value(2));
        for (int n = 0; n < 2; n++) {
            mvc.perform(delete(vote).with(voter).with(csrf())).andExpect(jsonPath("$.votes").value(1))
                    .andExpect(jsonPath("$.voted").value(false));
        }
    }

    @Test
    void searchIncludesLiteralSymbolsAndOnlyMineRequiresLogin() throws Exception {
        int post = create(INPUT.replace("새싹", "잎" + id.substring(0, 8)).replace("사진을", "%_사진을"));
        mvc.perform(get(BOARD).param("mine", "true")).andExpect(status().isUnauthorized());
        mvc.perform(board("mine", "true").with(voter)).andExpect(jsonPath("$.openCount").value(0));
        mvc.perform(board("mine", "true").with(author)).andExpect(jsonPath("$.items[0].id").value(post))
                .andExpect(jsonPath("$.items[0].details").doesNotExist());
        for (String q : new String[]{"잎" + id.substring(0, 8), "  %_사진  ", id}) {
            mvc.perform(get(BOARD).param("q", q).param("mine", "true").with(author))
                    .andExpect(jsonPath("$.items[0].id").value(post));
        }
        mvc.perform(get(BOARD).param("q", "_%").param("mine", "true").with(author))
                .andExpect(jsonPath("$.openCount").value(0));
        mvc.perform(get(BOARD).param("sort", "applied")).andExpect(status().isBadRequest());
    }

    @Test
    void votesChangeImmediatelyButTheCurrentReaderCanKeepTheOriginalPages() throws Exception {
        int first = create(INPUT);
        for (int i = 0; i < 15; i++) create(INPUT);
        String vote = BOARD + "/" + first + "/vote";
        mvc.perform(put(vote).with(voter).with(csrf())).andExpect(status().isOk());
        String order = "{\"deferredVotes\":[" + first + "]}";
        mvc.perform(post(BOARD + "/ranking").param("q", id).param("page", "1").with(voter).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(order))
                .andExpect(jsonPath("$.items[0].id").value(first)).andExpect(jsonPath("$.items[0].votes").value(1))
                .andExpect(jsonPath("$.items[0].voted").value(true));
        mvc.perform(board().with(voter)).andExpect(jsonPath("$.items[0].id").value(first));
        mvc.perform(delete(vote).with(voter).with(csrf())).andExpect(status().isOk());
        mvc.perform(post(BOARD + "/ranking").param("q", id).with(voter).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(order))
                .andExpect(jsonPath("$.items[0].id").value(first)).andExpect(jsonPath("$.items[0].votes").value(0))
                .andExpect(jsonPath("$.items[0].voted").value(false));
        mvc.perform(board("page", "1").with(voter)).andExpect(jsonPath("$.items[0].id").value(first));
    }

    @Test
    void personalRankingAcceptsLongVoteListsOnlyFromAuthenticatedReaders() throws Exception {
        int postId = create(INPUT);
        String ranking = BOARD + "/ranking";
        var json = new ObjectMapper().createObjectNode();
        var votes = json.putArray("deferredVotes");
        for (long i = 0; i < 1000; i++) votes.add(1000000000L + i);
        mvc.perform(post(ranking).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json.toString()))
                .andExpect(status().isUnauthorized());
        mvc.perform(post(ranking).with(voter).contentType(MediaType.APPLICATION_JSON).content(json.toString()))
                .andExpect(status().isForbidden());
        mvc.perform(post(ranking).param("q", id).with(voter).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(json.toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.items[0].id").value(postId))
                .andExpect(jsonPath("$.items[0].votes").value(0));
        votes.add(-1);
        mvc.perform(post(ranking).with(voter).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json.toString()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void pagesUseTheSameOrderAndCounts() throws Exception {
        int first = create(INPUT);
        for (int i = 0; i < 15; i++) create(INPUT);
        mvc.perform(board("sort", "latest")).andExpect(jsonPath("$.items.length()").value(15))
                .andExpect(jsonPath("$.openCount").value(16));
        mvc.perform(board("sort", "latest", "page", "1")).andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(first)).andExpect(jsonPath("$.openCount").value(16));
    }

    @Test
    void reopeningOneOfTwoSuggestionsKeepsTheOtherCreditAndExistingVotes() throws Exception {
        String firstName = "새싹" + id.substring(0, 8);
        String secondName = "구름" + id.substring(0, 8);
        int first = create(INPUT.replace("새싹", firstName));
        int second = create(INPUT.replace("새싹", secondName));
        mvc.perform(put(BOARD + "/" + first + "/vote").with(voter).with(csrf())).andExpect(status().isOk());
        for (int id : new int[]{first, second}) {
            mvc.perform(put(BOARD + "/" + id + "/application").with(admin).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON).content(LINK)).andExpect(status().isNoContent());
        }
        mvc.perform(get("/api/v1/terms"))
                .andExpect(jsonPath("$[?(@.id == 'carousel')].suggestedBy[*]", org.hamcrest.Matchers.hasItems(firstName, secondName)));
        mvc.perform(delete(BOARD + "/" + first + "/application?revision=1").with(admin).with(csrf()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/terms"))
                .andExpect(jsonPath("$[?(@.id == 'carousel')].suggestedBy[*]", org.hamcrest.Matchers.allOf(hasItem(secondName), not(hasItem(firstName)))));
        mvc.perform(board().with(voter)).andExpect(jsonPath("$.items[0].voted").value(true))
                .andExpect(jsonPath("$.items[0].votes").value(1)).andExpect(jsonPath("$.appliedCount").value(1));
    }

    @Test
    void onlyOpeningYourOwnAppliedPostClearsItsNotification() throws Exception {
        int post = create(INPUT);
        String path = BOARD + "/" + post;
        String notices = "/api/v1/users/me/suggestion-notifications";
        mvc.perform(get(notices)).andExpect(status().isUnauthorized());
        for (int revision : new int[]{0, 2}) {
            mvc.perform(put(path + "/application?revision=" + revision).with(admin).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON).content(LINK)).andExpect(status().isNoContent());
            mvc.perform(get(notices).with(voter)).andExpect(content().string("0"));
            mvc.perform(post(path + "/views").with(voter).with(csrf())).andExpect(jsonPath("$.unread").value(false));
            mvc.perform(get(path).with(author)).andExpect(jsonPath("$.unread").value(true));
            mvc.perform(get(notices).with(author)).andExpect(content().string("1"));
            if (revision == 0) {
                mvc.perform(post(path + "/views").with(author).with(csrf())).andExpect(jsonPath("$.unread").value(false));
                mvc.perform(get(notices).with(author)).andExpect(content().string("0"));
            }
            mvc.perform(delete(path + "/application?revision=" + (revision + 1)).with(admin).with(csrf()))
                    .andExpect(status().isNoContent());
            mvc.perform(get(notices).with(author)).andExpect(content().string("0"));
        }
    }

    @Test
    void onlyAuthorMayChangeTheCurrentOpenVersion() throws Exception {
        int post = create(INPUT);
        String path = BOARD + "/" + post;
        String original = path + "?revision=0";
        String next = path + "?revision=1";
        mvc.perform(put(path + "/vote").with(voter).with(csrf())).andExpect(status().isOk());
        mvc.perform(put(original).with(voter).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(INPUT))
                .andExpect(status().isForbidden());
        mvc.perform(delete(original).with(voter).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(put(original).with(author).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(INPUT.replace("사진을 옆으로 넘기기", "넘기는 사진")))
                .andExpect(jsonPath("$.revision").value(1)).andExpect(jsonPath("$.title").value("넘기는 사진"))
                .andExpect(jsonPath("$.votes").value(1));
        mvc.perform(delete(original).with(author).with(csrf())).andExpect(status().isConflict());
        mvc.perform(put(path + "/application").with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(LINK)).andExpect(status().isConflict());
        mvc.perform(put(path + "/application?revision=1").with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(LINK)).andExpect(status().isNoContent());
        mvc.perform(put(next).with(author).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(INPUT))
                .andExpect(status().isConflict());
        mvc.perform(delete(path + "?revision=2").with(author).with(csrf())).andExpect(status().isConflict());
        mvc.perform(delete(path + "/application?revision=2").with(admin).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(delete(path + "?revision=3").with(author).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get(path)).andExpect(status().isNotFound());
    }

    @Test
    void oldWindowCannotUndoLaterApplicationEvenToSameBlock() throws Exception {
        int post = create(INPUT);
        String detail = BOARD + "/" + post;
        String url = detail + "/application";
        for (int revision : new int[]{0, 2}) {
            mvc.perform(put(url + "?revision=" + revision).with(admin).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON).content(LINK)).andExpect(status().isNoContent());
            mvc.perform(delete(url + "?revision=1").with(admin).with(csrf()))
                    .andExpect(revision == 0 ? status().isNoContent() : status().isConflict());
        }
        mvc.perform(get(detail)).andExpect(status().isOk()).andExpect(jsonPath("$.revision").value(3))
                .andExpect(jsonPath("$.termId").value("carousel")).andExpect(jsonPath("$.views").value(0));
        mvc.perform(get(BOARD).param("q", "Carousel").param("mine", "true").param("status", "applied")
                .param("sort", "applied").with(author)).andExpect(jsonPath("$.items[0].id").value(post));
    }

    @Test
    void onlyVerifiedDevelopersCanLinkAndReopenSuggestions() throws Exception {
        String name = "새싹" + id.substring(0, 8);
        int post = create(INPUT.replace("새싹", name));
        String application = BOARD + "/" + post + "/application";
        mvc.perform(board().with(admin)).andExpect(jsonPath("$.canApply").value(true));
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
        mvc.perform(board()).andExpect(jsonPath("$.openCount").value(0))
                .andExpect(jsonPath("$.appliedCount").value(1)).andExpect(jsonPath("$.items").isEmpty());
        mvc.perform(board("status", "applied"))
                .andExpect(jsonPath("$.items[0].termId").value("carousel"))
                .andExpect(jsonPath("$.items[0].appliedAt").isNotEmpty());
        mvc.perform(get("/api/v1/terms")).andExpect(jsonPath("$[?(@.id == 'carousel')].suggestedBy[*]", hasItem(name)));
        mvc.perform(put(BOARD + "/" + post + "/vote").with(voter).with(csrf()))
                .andExpect(status().isConflict());
        mvc.perform(delete(application).with(voter).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(delete(application).with(admin).with(csrf())).andExpect(status().isConflict());
        mvc.perform(delete(application + "?revision=1").with(admin).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(board()).andExpect(jsonPath("$.items[0].id").value(post));
        mvc.perform(get("/api/v1/terms")).andExpect(jsonPath("$[?(@.id == 'carousel')].suggestedBy[*]", not(hasItem(name))));
    }
}
