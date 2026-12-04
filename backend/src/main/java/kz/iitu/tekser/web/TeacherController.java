package kz.iitu.tekser.web;

import kz.iitu.tekser.model.*;
import kz.iitu.tekser.service.Views;
import kz.iitu.tekser.store.DataStore;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Predicate;

import static kz.iitu.tekser.service.Views.map;

/** Instructor side: dashboard, submissions of an assignment, gradebook, grading, new assignment, CSV export. */
@RestController
@RequestMapping("/api")
public class TeacherController {

    private final DataStore db;
    private final Views views;

    public TeacherController(DataStore db, Views views) {
        this.db = db;
        this.views = views;
    }

    private static boolean blank(String s) { return s == null || s.isBlank(); }

    @GetMapping("/teacher/overview")
    public Map<String, Object> overview(@RequestParam(required = false) String courseId,
                                        @RequestParam(required = false) String groupId,
                                        @RequestAttribute(AuthInterceptor.USER) User me) {
        AuthInterceptor.requireTeacher(me);
        List<Course> courses = views.visibleCourses(me).stream().filter(c -> blank(courseId) || c.id().equals(courseId)).toList();
        List<Assignment> assignments = db.assignments.stream()
                .filter(a -> courses.stream().anyMatch(c -> c.id().equals(a.courseId())) && (blank(groupId) || a.groupIds().contains(groupId)))
                .toList();
        Set<String> ids = new HashSet<>(assignments.stream().map(Assignment::id).toList());
        Predicate<Submission> inScope = s -> ids.contains(s.assignmentId)
                && (blank(groupId) || db.user(s.studentId).map(u -> u.groupId().equals(groupId)).orElse(false));

        List<Submission> latestOnly = db.submissions.stream().filter(inScope)
                .filter(s -> db.latest(s.assignmentId, s.studentId) == s).toList();
        List<Submission> queue = latestOnly.stream().filter(s -> "awaiting".equals(Views.stateOf(s)))
                .sorted(Comparator.comparing(s -> s.createdAt)).toList();
        List<Submission> recent = db.submissions.stream().filter(inScope)
                .sorted(Comparator.comparing((Submission s) -> s.createdAt).reversed()).limit(8).toList();
        Instant weekAgo = Instant.now().minus(7, ChronoUnit.DAYS);
        List<Submission> ok = latestOnly.stream().filter(s -> s.result != null && "ok".equals(s.result.verdict())).toList();

        // Per-course summary for the course cards on the dashboard
        Instant now = Instant.now();
        List<Map<String, Object>> courseCards = courses.stream().map(c -> {
            List<Assignment> ca = assignments.stream().filter(a -> a.courseId().equals(c.id())).toList();
            long students = db.students().stream().filter(u -> c.groupIds().contains(u.groupId()) && (blank(groupId) || u.groupId().equals(groupId))).count();
            long awaiting = queue.stream().filter(s -> ca.stream().anyMatch(a -> a.id().equals(s.assignmentId))).count();
            Assignment next = ca.stream().filter(a -> a.deadline().isAfter(now)).min(Comparator.comparing(Assignment::deadline)).orElse(null);
            return map("id", c.id(), "students", students, "assignments", ca.size(),
                    "active", ca.stream().filter(a -> a.deadline().isAfter(now)).count(),
                    "awaiting", awaiting,
                    "nextDeadline", next == null ? null : map("id", next.id(), "title", next.title(), "deadline", next.deadline()));
        }).toList();

        return map(
                "courses", courseCards,
                "assignments", assignments.stream().map(a -> { var m = views.assignment(a); m.put("stats", views.stats(a, groupId)); return m; }).toList(),
                "queue", queue.stream().map(this::row).toList(),
                "recent", recent.stream().map(this::row).toList(),
                "stats", map(
                        "awaiting", queue.size(),
                        "checksWeek", db.submissions.stream().filter(inScope).filter(s -> s.createdAt.isAfter(weekAgo)).count(),
                        "errors", latestOnly.stream().filter(s -> List.of("build_error", "timeout").contains(Views.stateOf(s))).count(),
                        "avgTests", ok.isEmpty() ? null : Math.round(ok.stream().mapToDouble(s -> (double) s.result.testsPassed() / s.result.testsTotal()).average().orElse(0) * 100)));
    }

    private Map<String, Object> row(Submission s) {
        Assignment a = db.assignment(s.assignmentId).orElseThrow();
        Map<String, Object> m = views.summary(s);
        m.put("assignment", map("id", a.id(), "title", a.title(), "courseId", a.courseId()));
        m.put("student", views.studentRef(db.user(s.studentId).orElseThrow()));
        return m;
    }

    @GetMapping("/assignments/{id}/submissions")
    public Map<String, Object> submissions(@PathVariable String id, @RequestParam(required = false) String groupId,
                                           @RequestAttribute(AuthInterceptor.USER) User me) {
        AuthInterceptor.requireTeacher(me);
        Assignment a = db.assignment(id).orElseThrow(ApiException::notFound);
        List<Map<String, Object>> rows = views.studentsFor(a, groupId).stream().map(u -> {
            List<Submission> at = db.attempts(a.id(), u.id());
            Submission latest = at.isEmpty() ? null : at.get(0);
            return map("student", views.studentRef(u), "latest", views.summary(latest), "attempts", at.size(), "state", Views.stateOf(latest));
        }).toList();
        return map("assignment", views.assignment(a), "stats", views.stats(a, groupId), "rows", rows);
    }

    @GetMapping("/assignments/{id}/export.csv")
    public ResponseEntity<byte[]> export(@PathVariable String id, @RequestParam(required = false) String groupId,
                                         @RequestAttribute(AuthInterceptor.USER) User me) {
        AuthInterceptor.requireTeacher(me);
        Assignment a = db.assignment(id).orElseThrow(ApiException::notFound);
        StringBuilder csv = new StringBuilder("﻿student,group,attempt,status,tests,time_s,memory_mb,score\n");
        for (User u : views.studentsFor(a, groupId)) {
            Submission s = db.latest(a.id(), u.id());
            CheckResult r = s == null ? null : s.result;
            csv.append(String.join(",", u.name(), db.groupName(u.groupId()),
                    s == null ? "" : String.valueOf(s.attempt), Views.stateOf(s),
                    r == null || r.tests().isEmpty() ? "" : r.testsPassed() + "/" + r.testsTotal(),
                    r == null || r.metrics() == null ? "" : String.valueOf(r.metrics().timeSec()),
                    r == null || r.metrics() == null ? "" : String.valueOf(r.metrics().memMb()),
                    s == null || s.grade == null ? "" : String.valueOf(s.grade.score()))).append('\n');
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + a.id() + "-grades.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv.toString().getBytes(StandardCharsets.UTF_8));
    }

    @GetMapping("/courses/{id}/gradebook")
    public Map<String, Object> gradebook(@PathVariable String id, @RequestParam(required = false) String groupId,
                                         @RequestAttribute(AuthInterceptor.USER) User me) {
        AuthInterceptor.requireTeacher(me);
        Course c = db.course(id).orElseThrow(ApiException::notFound);
        List<Assignment> as = db.assignments.stream()
                .filter(a -> a.courseId().equals(c.id()) && (blank(groupId) || a.groupIds().contains(groupId))).toList();
        List<Map<String, Object>> students = db.students().stream()
                .filter(u -> c.groupIds().contains(u.groupId()) && (blank(groupId) || u.groupId().equals(groupId)))
                .map(u -> {
                    Map<String, Object> cells = new LinkedHashMap<>();
                    List<Integer> scores = new ArrayList<>();
                    for (Assignment a : as) {
                        Submission s = db.latest(a.id(), u.id());
                        cells.put(a.id(), views.summary(s));
                        if (s != null && s.grade != null) scores.add(s.grade.score());
                    }
                    Map<String, Object> m = views.studentRef(u);
                    m.put("cells", cells);
                    m.put("avg", scores.isEmpty() ? null : (int) Math.round(scores.stream().mapToInt(Integer::intValue).average().orElse(0)));
                    return m;
                }).toList();
        return map("course", c, "blocks", db.blocks.stream().filter(b -> b.courseId().equals(c.id())).toList(),
                "assignments", as.stream().map(views::assignment).toList(), "students", students);
    }

    @PostMapping("/submissions/{id}/grade")
    public Map<String, Object> grade(@PathVariable String id, @RequestBody Map<String, Object> body,
                                     @RequestAttribute(AuthInterceptor.USER) User me) {
        AuthInterceptor.requireTeacher(me);
        Submission s = db.submission(id).orElseThrow(ApiException::notFound);
        double score;
        try { score = Double.parseDouble(String.valueOf(body.get("score"))); } catch (NumberFormatException e) { score = -1; }
        if (score < 0 || score > 100) throw ApiException.badRequest("Score must be 0–100");
        s.grade = new Grade((int) Math.round(score), String.valueOf(body.getOrDefault("comment", "")), me.id(), Instant.now());
        return views.summary(s);
    }

    @PostMapping("/assignments")
    public ResponseEntity<Map<String, Object>> create(@RequestBody Map<String, Object> b, @RequestAttribute(AuthInterceptor.USER) User me) {
        AuthInterceptor.requireTeacher(me);
        Course c = db.course(str(b, "courseId", "")).orElseThrow(() -> ApiException.badRequest("Unknown course"));
        if (!me.role().equals("admin") && !c.teacherId().equals(me.id())) throw ApiException.badRequest("Unknown course");
        String title = str(b, "title", "").trim();
        String deadline = str(b, "deadline", "");
        if (title.isEmpty() || deadline.isEmpty()) throw ApiException.badRequest("Title and deadline are required");

        @SuppressWarnings("unchecked")
        List<String> requested = (List<String>) b.getOrDefault("groupIds", List.of());
        List<String> groupIds = (requested.isEmpty() ? c.groupIds() : requested).stream().filter(c.groupIds()::contains).toList();
        @SuppressWarnings("unchecked")
        List<String> tests = ((List<String>) b.getOrDefault("testNames", List.of())).stream().filter(t -> !t.isBlank()).toList();

        Instant dl;
        try {
            dl = deadline.length() == 16
                    ? java.time.LocalDateTime.parse(deadline).atZone(java.time.ZoneId.of("Asia/Almaty")).toInstant()
                    : Instant.parse(deadline);
        } catch (java.time.format.DateTimeParseException e) {
            throw ApiException.badRequest("Invalid deadline date: " + deadline);
        }
        Assignment a = new Assignment("n" + Long.toString(System.currentTimeMillis(), 36), c.id(),
                str(b, "blockId", c.id() + "-m2"), str(b, "type", "lab"),
                new L10n(title, title), new L10n(str(b, "description", ""), str(b, "description", "")), dl,
                new Env(str(b, "image", "node:20-alpine"), str(b, "build", "npm ci"), str(b, "run", "npm start"), str(b, "test", "npm test"), null),
                new Limits(num(b, "timeSec", 120), num(b, "memMb", 512), num(b, "cpu", 1), Boolean.TRUE.equals(b.get("network"))),
                num(b, "maxAttempts", 5), tests.isEmpty() ? List.of("test 1", "test 2", "test 3") : tests,
                groupIds, "ZIP ≤ 50 MB / Git", Instant.now());
        db.assignments.add(a);
        return ResponseEntity.status(HttpStatus.CREATED).body(views.assignment(a));
    }

    private static String str(Map<String, Object> b, String k, String def) {
        Object v = b.get(k);
        return v == null || String.valueOf(v).isBlank() ? def : String.valueOf(v);
    }

    private static int num(Map<String, Object> b, String k, int def) {
        try { return (int) Double.parseDouble(String.valueOf(b.get(k))); } catch (Exception e) { return def; }
    }
}
