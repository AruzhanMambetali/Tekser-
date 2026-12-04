package kz.iitu.tekser.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.iitu.tekser.model.*;
import kz.iitu.tekser.store.DataStore;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * Builds JSON views (maps) for the frontend and the shared business rules:
 * the UI status of an attempt, visibility of courses and assignment statistics.
 */
@Service
public class Views {

    private final DataStore db;
    private final ObjectMapper json;

    public Views(DataStore db, ObjectMapper json) {
        this.db = db;
        this.json = json;
    }

    /** Map builder that allows null values (Map.of does not). */
    public static Map<String, Object> map(Object... kv) {
        Map<String, Object> m = new LinkedHashMap<>();
        for (int i = 0; i < kv.length; i += 2) m.put((String) kv[i], kv[i + 1]);
        return m;
    }

    /** Status shown in the UI for the latest attempt of a student. */
    public static String stateOf(Submission s) {
        if (s == null) return "not_submitted";
        if (!s.isDone() || s.result == null) return "checking";
        if ("build_error".equals(s.result.verdict())) return "build_error";
        if ("timeout".equals(s.result.verdict())) return "timeout";
        if (s.grade != null) return "graded";
        return "awaiting";
    }

    public Map<String, Object> user(User u) {
        if (u == null) return null;
        return map("id", u.id(), "name", u.name(), "role", u.role(), "groupId", u.groupId(), "email", u.email());
    }

    public Map<String, Object> summary(Submission s) {
        if (s == null) return null;
        CheckResult r = s.result;
        return map("id", s.id, "attempt", s.attempt, "createdAt", s.createdAt, "status", s.status, "stage", s.stage, "state", stateOf(s),
                "testsPassed", r == null ? null : r.testsPassed(),
                "testsTotal", r == null ? null : r.testsTotal(),
                "timeSec", r == null || r.metrics() == null ? null : r.metrics().timeSec(),
                "memMb", r == null || r.metrics() == null ? null : r.metrics().memMb(),
                "score", s.grade == null ? null : s.grade.score());
    }

    public Map<String, Object> assignment(Assignment a) {
        Map<String, Object> m = json.convertValue(a, new TypeReference<LinkedHashMap<String, Object>>() {});
        m.put("course", db.course(a.courseId()).orElse(null));
        m.put("block", db.block(a.blockId()).orElse(null));
        m.put("groups", a.groupIds().stream().map(g -> db.group(g).orElse(null)).toList());
        return m;
    }

    public List<Course> visibleCourses(User u) {
        return switch (u.role()) {
            case "admin" -> db.courses;
            case "teacher" -> db.courses.stream().filter(c -> c.teacherId().equals(u.id())).toList();
            default -> db.courses.stream().filter(c -> c.groupIds().contains(u.groupId())).toList();
        };
    }

    public List<User> studentsFor(Assignment a, String groupId) {
        return db.students().stream()
                .filter(u -> a.groupIds().contains(u.groupId()) && (groupId == null || groupId.isBlank() || u.groupId().equals(groupId)))
                .toList();
    }

    public Map<String, Object> stats(Assignment a, String groupId) {
        List<User> students = studentsFor(a, groupId);
        List<Submission> latest = students.stream().map(u -> db.latest(a.id(), u.id())).toList();
        List<String> states = latest.stream().map(Views::stateOf).toList();
        List<Submission> ok = latest.stream().filter(s -> s != null && s.result != null && "ok".equals(s.result.verdict())).toList();
        Double avg = ok.isEmpty() ? null
                : Math.round(ok.stream().mapToDouble(s -> (double) s.result.testsPassed() / s.result.testsTotal()).average().orElse(0) * 100) / 100.0;
        return map("students", students.size(),
                "submitted", states.stream().filter(s -> !s.equals("not_submitted")).count(),
                "awaiting", states.stream().filter(s -> s.equals("awaiting")).count(),
                "errors", states.stream().filter(s -> s.equals("build_error") || s.equals("timeout")).count(),
                "graded", states.stream().filter(s -> s.equals("graded")).count(),
                "avgTests", avg);
    }

    public Map<String, Object> studentRef(User u) {
        Map<String, Object> m = user(u);
        m.put("group", db.groupName(u.groupId()));
        return m;
    }
}
