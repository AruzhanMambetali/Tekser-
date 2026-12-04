package kz.iitu.tekser.web;

import kz.iitu.tekser.check.CheckWorker;
import kz.iitu.tekser.model.Course;
import kz.iitu.tekser.model.User;
import kz.iitu.tekser.service.Views;
import kz.iitu.tekser.store.DataStore;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static kz.iitu.tekser.service.Views.map;

/** Login, health check and the catalog (courses, groups, streams, blocks) visible to the current user. */
@RestController
@RequestMapping("/api")
public class AuthController {

    private final DataStore db;
    private final Views views;
    private final CheckWorker worker;

    public AuthController(DataStore db, Views views, CheckWorker worker) {
        this.db = db;
        this.views = views;
        this.worker = worker;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return map("ok", true, "queue", worker.queued(), "active", worker.active());
    }

    @GetMapping("/auth/demo-users")
    public List<Map<String, Object>> demoUsers() {
        return List.of("g1s1", "g4s1", "t1", "t2").stream()
                .map(id -> db.user(id).orElseThrow())
                .map(u -> { var m = views.user(u); m.put("group", db.groupName(u.groupId())); return m; })
                .toList();
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        User u = db.users.stream()
                .filter(x -> x.id().equals(body.get("userId")) || x.email().equalsIgnoreCase(String.valueOf(body.get("email"))))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Unknown user"));
        return map("user", views.user(u), "token", u.id());
    }

    @GetMapping("/meta")
    public Map<String, Object> meta(@RequestAttribute(AuthInterceptor.USER) User me) {
        List<Course> courses = views.visibleCourses(me);
        Set<String> groupIds = new HashSet<>();
        courses.forEach(c -> groupIds.addAll(c.groupIds()));
        var meView = views.user(me);
        meView.put("group", me.groupId() == null ? null : db.group(me.groupId()).orElse(null));
        return map(
                "me", meView,
                "courses", courses.stream().map(c -> {
                    var m = map("id", c.id(), "code", c.code(), "color", c.color(), "teacherId", c.teacherId(), "groupIds", c.groupIds(), "title", c.title());
                    m.put("teacher", views.user(db.user(c.teacherId()).orElse(null)));
                    return m;
                }).toList(),
                "groups", db.groups.stream().filter(g -> groupIds.contains(g.id())).toList(),
                "streams", db.streams,
                "blocks", db.blocks.stream().filter(b -> courses.stream().anyMatch(c -> c.id().equals(b.courseId()))).toList());
    }
}
