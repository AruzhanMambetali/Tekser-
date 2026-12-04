package kz.iitu.tekser.web;

import kz.iitu.tekser.check.CheckWorker;
import kz.iitu.tekser.model.*;
import kz.iitu.tekser.service.Views;
import kz.iitu.tekser.store.DataStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.*;
import java.util.regex.Pattern;

import static kz.iitu.tekser.service.Views.map;

/** Student side: overview, assignment page, submitting a new version, reading a report. */
@RestController
@RequestMapping("/api")
public class StudentController {

    private static final Pattern REPO = Pattern.compile("^https://(github\\.com|gitlab\\.com|bitbucket\\.org)/[\\w.-]+/[\\w.-]+.*");

    private final DataStore db;
    private final Views views;
    private final CheckWorker worker;
    private final Path uploadDir;

    public StudentController(DataStore db, Views views, CheckWorker worker, @Value("${tekser.upload-dir}") String uploadDir) throws IOException {
        this.db = db;
        this.views = views;
        this.worker = worker;
        this.uploadDir = Files.createDirectories(Path.of(uploadDir));
    }

    @GetMapping("/student/overview")
    public Map<String, Object> overview(@RequestAttribute(AuthInterceptor.USER) User me) {
        List<Map<String, Object>> list = new ArrayList<>();
        for (Assignment a : db.assignments) {
            if (!a.groupIds().contains(me.groupId())) continue;
            List<Submission> attempts = db.attempts(a.id(), me.id());
            Submission latest = attempts.isEmpty() ? null : attempts.get(0);
            Map<String, Object> m = views.assignment(a);
            m.put("latest", views.summary(latest));
            m.put("attemptsUsed", attempts.size());
            m.put("state", Views.stateOf(latest));
            list.add(m);
        }
        Instant now = Instant.now();
        List<Map<String, Object>> graded = list.stream().filter(m -> "graded".equals(m.get("state"))).toList();
        Integer avg = graded.isEmpty() ? null : (int) Math.round(graded.stream()
                .mapToInt(m -> (Integer) ((Map<?, ?>) m.get("latest")).get("score")).average().orElse(0));
        return map("assignments", list, "stats", map(
                "active", list.stream().filter(m -> ((Instant) db.assignment((String) m.get("id")).orElseThrow().deadline()).isAfter(now) && !"graded".equals(m.get("state"))).count(),
                "awaiting", list.stream().filter(m -> "awaiting".equals(m.get("state"))).count(),
                "needsFix", list.stream().filter(m -> "build_error".equals(m.get("state")) || "timeout".equals(m.get("state"))).count(),
                "avgScore", avg,
                "gradedCount", graded.size()));
    }

    @GetMapping("/assignments/{id}")
    public Map<String, Object> assignment(@PathVariable String id, @RequestAttribute(AuthInterceptor.USER) User me) {
        Assignment a = db.assignment(id).orElseThrow(ApiException::notFound);
        Map<String, Object> m = views.assignment(a);
        m.put("teacher", views.user(db.user(db.course(a.courseId()).orElseThrow().teacherId()).orElse(null)));
        m.put("attempts", me.isStudent() ? db.attempts(a.id(), me.id()).stream().map(views::summary).toList() : List.of());
        return m;
    }

    /** Submit a ZIP archive (multipart form). */
    @PostMapping(value = "/assignments/{id}/submissions", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> submitForm(@PathVariable String id,
                                                          @RequestParam(required = false) MultipartFile file,
                                                          @RequestParam(required = false) String repoUrl,
                                                          @RequestParam(required = false, defaultValue = "") String comment,
                                                          @RequestAttribute(AuthInterceptor.USER) User me) throws IOException {
        Source source;
        if (file != null && !file.isEmpty()) {
            String name = Objects.requireNonNullElse(file.getOriginalFilename(), "project.zip");
            if (!name.toLowerCase(Locale.ROOT).endsWith(".zip")) throw ApiException.badRequest("Only .zip archives are accepted");
            String stored = UUID.randomUUID() + ".zip";
            file.transferTo(uploadDir.resolve(stored).toAbsolutePath());
            source = Source.zip(name, (int) (file.getSize() / 1024), stored);
        } else {
            source = gitSource(repoUrl);
        }
        return create(id, me, source, comment);
    }

    /** Submit a repository link as JSON: {"repoUrl": "...", "comment": "..."}. */
    @PostMapping(value = "/assignments/{id}/submissions", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> submitJson(@PathVariable String id, @RequestBody Map<String, String> body,
                                                          @RequestAttribute(AuthInterceptor.USER) User me) {
        return create(id, me, gitSource(body.get("repoUrl")), body.getOrDefault("comment", ""));
    }

    private static Source gitSource(String url) {
        if (url == null || url.isBlank()) throw ApiException.badRequest("Attach a ZIP file or a repository URL");
        if (!REPO.matcher(url.trim()).matches()) throw ApiException.badRequest("Invalid repository URL");
        return Source.git(url.trim());
    }

    private ResponseEntity<Map<String, Object>> create(String assignmentId, User me, Source source, String comment) {
        Assignment a = db.assignment(assignmentId).orElseThrow(ApiException::notFound);
        if (!me.isStudent()) throw ApiException.forbidden("Students only");
        if (!a.groupIds().contains(me.groupId())) throw ApiException.forbidden("This assignment is not for your group");
        List<Submission> prev = db.attempts(a.id(), me.id());
        if (prev.size() >= a.maxAttempts()) throw ApiException.conflict("Attempt limit reached");
        if (!prev.isEmpty() && !prev.get(0).isDone()) throw ApiException.conflict("Previous attempt is still being checked");
        int attempt = prev.isEmpty() ? 1 : prev.get(0).attempt + 1;
        Submission s = new Submission(db.nextSubmissionId(), a.id(), me.id(), attempt, Instant.now(), source, comment);
        db.submissions.add(s);
        worker.enqueue(s, a);
        return ResponseEntity.status(HttpStatus.CREATED).body(views.summary(s));
    }

    @GetMapping("/submissions/{id}")
    public Map<String, Object> submission(@PathVariable String id, @RequestAttribute(AuthInterceptor.USER) User me) {
        Submission s = db.submission(id).orElseThrow(ApiException::notFound);
        if (me.isStudent() && !s.studentId.equals(me.id())) throw ApiException.forbidden("Forbidden");
        Assignment a = db.assignment(s.assignmentId).orElseThrow();
        User student = db.user(s.studentId).orElseThrow();
        List<Submission> all = db.attempts(a.id(), student.id());
        Submission prev = all.stream().filter(x -> x.attempt == s.attempt - 1).findFirst().orElse(null);

        Map<String, Object> m = views.summary(s);
        m.put("source", s.source);
        m.put("comment", s.comment);
        m.put("result", s.result);
        m.put("stages", CheckWorker.STAGES);
        m.put("queuePosition", worker.queuePosition(s.id));
        m.put("assignment", views.assignment(a));
        var st = views.user(student);
        st.put("group", db.group(student.groupId()).orElse(null));
        m.put("student", st);
        m.put("previous", views.summary(prev));
        m.put("attempts", all.stream().map(views::summary).toList());
        m.put("grade", s.grade == null ? null : map("score", s.grade.score(), "comment", s.grade.comment(), "by", s.grade.by(), "at", s.grade.at(),
                "byName", db.user(s.grade.by()).map(User::name).orElse(null)));
        return m;
    }
}
