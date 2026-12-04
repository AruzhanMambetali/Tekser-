package kz.iitu.tekser;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** API tests (QA part). Run: mvn test */
@SpringBootTest(properties = {"tekser.stage-ms=20", "tekser.upload-dir=target/test-uploads"})
@AutoConfigureMockMvc
class ApiTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private JsonNode body(ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString());
    }

    private JsonNode getJson(String url, String user) throws Exception {
        return body(mvc.perform(get(url).header("X-User-Id", user)).andExpect(status().isOk()));
    }

    private JsonNode submitRepo(String assignment, String user, String repoUrl) throws Exception {
        return body(mvc.perform(post("/api/assignments/" + assignment + "/submissions").header("X-User-Id", user)
                .contentType(MediaType.APPLICATION_JSON).content("{\"repoUrl\":\"" + repoUrl + "\"}")).andExpect(status().isCreated()));
    }

    private JsonNode waitDone(String id, String user) throws Exception {
        JsonNode s = null;
        for (int i = 0; i < 100; i++) {
            s = getJson("/api/submissions/" + id, user);
            if ("done".equals(s.get("status").asText())) return s;
            Thread.sleep(30);
        }
        fail("check did not finish");
        return s;
    }

    @Test
    void requestsWithoutUserAreRejected() throws Exception {
        mvc.perform(get("/api/meta")).andExpect(status().isUnauthorized());
    }

    @Test
    void loginWorksFromAnyLocalDevPort() throws Exception {
        // Regression: Vite moves to 5174 when 5173 is busy; login used to fail with 403 (CORS).
        for (String origin : new String[]{"http://localhost:5173", "http://localhost:5174"}) {
            mvc.perform(post("/api/auth/login").header("Origin", origin)
                            .contentType(MediaType.APPLICATION_JSON).content("{\"userId\":\"g1s1\"}"))
                    .andExpect(status().isOk());
        }
        mvc.perform(post("/api/auth/login").header("Origin", "https://evil.example")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"userId\":\"g1s1\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void studentSeesOnlyCoursesOfTheirGroup() throws Exception {
        JsonNode meta = getJson("/api/meta", "g4s1"); // CS-2401
        assertEquals(3, meta.get("courses").size()); // Java backend, Mobile, OOP
        meta.get("courses").forEach(c -> assertTrue(c.get("groupIds").toString().contains("g4")));
    }

    @Test
    void teacherSeesAllOwnCoursesAcrossStreams() throws Exception {
        JsonNode meta = getJson("/api/meta", "t1");
        assertEquals(4, meta.get("courses").size());
        assertEquals(5, meta.get("groups").size());
    }

    @Test
    void studentCannotOpenTeacherEndpoints() throws Exception {
        mvc.perform(get("/api/teacher/overview").header("X-User-Id", "g1s1")).andExpect(status().isForbidden());
    }

    @Test
    void submissionsCanBeFilteredByGroup() throws Exception {
        JsonNode all = getJson("/api/assignments/w3/submissions", "t1");
        JsonNode g1 = getJson("/api/assignments/w3/submissions?groupId=g1", "t1");
        assertEquals(18, all.get("rows").size());
        assertEquals(6, g1.get("rows").size());
        g1.get("rows").forEach(r -> assertEquals("g1", r.get("student").get("groupId").asText()));
    }

    @Test
    void invalidRepositoryUrlIsRejected() throws Exception {
        mvc.perform(post("/api/assignments/w4/submissions").header("X-User-Id", "g1s2")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"repoUrl\":\"ftp://evil\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void onlyZipArchivesAreAccepted() throws Exception {
        mvc.perform(multipart("/api/assignments/w4/submissions").file(new MockMultipartFile("file", "virus.exe", "application/octet-stream", new byte[10]))
                .header("X-User-Id", "g1s3")).andExpect(status().isBadRequest());
    }

    @Test
    void submissionGoesThroughQueueAndProducesReport() throws Exception {
        JsonNode created = submitRepo("w4", "g1s1", "https://github.com/demo/lab4");
        JsonNode s = waitDone(created.get("id").asText(), "g1s1");
        assertEquals(s.get("assignment").get("testNames").size(), s.get("result").get("testsTotal").asInt());
        assertTrue(s.get("result").get("metrics").get("memMb").asInt() <= s.get("assignment").get("limits").get("memMb").asInt());
    }

    @Test
    void sourceWithFailEndsWithBuildError() throws Exception {
        JsonNode created = submitRepo("a3", "g1s1", "https://github.com/demo/fail-build");
        assertEquals("build_error", waitDone(created.get("id").asText(), "g1s1").get("state").asText());
    }

    @Test
    void anotherStudentCannotReadMySubmission() throws Exception {
        String id = getJson("/api/assignments/w3", "g1s1").get("attempts").get(0).get("id").asText();
        mvc.perform(get("/api/submissions/" + id).header("X-User-Id", "g1s2")).andExpect(status().isForbidden());
    }

    @Test
    void teacherGradesSubmissionAndScoreIsValidated() throws Exception {
        String id = getJson("/api/assignments/w3", "g1s1").get("attempts").get(0).get("id").asText();
        mvc.perform(post("/api/submissions/" + id + "/grade").header("X-User-Id", "t1")
                .contentType(MediaType.APPLICATION_JSON).content("{\"score\":150}")).andExpect(status().isBadRequest());
        JsonNode ok = body(mvc.perform(post("/api/submissions/" + id + "/grade").header("X-User-Id", "t1")
                .contentType(MediaType.APPLICATION_JSON).content("{\"score\":85,\"comment\":\"Good\"}")).andExpect(status().isOk()));
        assertEquals(85, ok.get("score").asInt());
    }

    @Test
    void newAssignmentWithInvalidDeadlineIsRejected() throws Exception {
        // Regression: a mistyped year (e.g. 202623) used to cause 500 Internal Server Error.
        mvc.perform(post("/api/assignments").header("X-User-Id", "t1").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":\"c1\",\"title\":\"Lab\",\"deadline\":\"+202623-12-12T23:59\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/assignments").header("X-User-Id", "t1").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":\"c1\",\"title\":\"Lab\",\"deadline\":\"2026-12-12T23:59\",\"groupIds\":[\"g1\"]}"))
                .andExpect(status().isCreated());
    }

    @Test
    void gradebookGroupsAssignmentsByBlocks() throws Exception {
        JsonNode gb = getJson("/api/courses/c4/gradebook?groupId=g5", "t1");
        assertEquals(3, gb.get("blocks").size());
        assertEquals(6, gb.get("students").size());
    }
}
