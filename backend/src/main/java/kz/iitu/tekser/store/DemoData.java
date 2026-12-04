package kz.iitu.tekser.store;

import kz.iitu.tekser.check.ResultGenerator;
import kz.iitu.tekser.model.*;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;

/** Demo data: 2 streams, 5 groups, 30 students, 2 teachers, 7 courses. Deterministic (seed 42). */
final class DemoData {

    private static final ZoneId ALMATY = ZoneId.of("Asia/Almaty");
    private final DataStore db;
    private final Random rnd = new Random(42);

    private DemoData(DataStore db) { this.db = db; }

    static void load(DataStore db) { new DemoData(db).run(); }

    private static Instant at(String local) { return LocalDateTime.parse(local).atZone(ALMATY).toInstant(); }
    private static L10n t(String ru, String en) { return new L10n(ru, en); }

    // ---------------------------------------------------------------- environments and tests
    private static final Env NODE = new Env("node:20-alpine", "npm ci", "npm start", "npm test", 3000);
    private static final Env JAVA = new Env("maven:3.9-eclipse-temurin-21", "mvn -q package -DskipTests", "java -jar target/app.jar", "mvn -q test", null);
    private static final Env SPRING = new Env("maven:3.9-eclipse-temurin-21", "mvn -q package -DskipTests", "java -jar target/app.jar", "mvn -q test", 8080);
    private static final Env ANDROID = new Env("gradle:8.10-jdk21", "./gradlew assembleDebug", "emulator (headless)", "./gradlew testDebugUnitTest", null);
    private static final Env PG = new Env("postgres:16", "psql -f schema.sql", "psql -f queries.sql", "pg_prove tests/", null);

    private static final Map<String, List<String>> TESTS = Map.ofEntries(
            Map.entry("html", List.of("valid HTML", "responsive at 375px", "semantic tags", "images have alt")),
            Map.entry("forms", List.of("required fields", "email format", "error messages shown", "submit sends JSON", "reset clears form")),
            Map.entry("rest", List.of("GET /users returns list", "GET /users/:id existing user", "GET /users/:id 404 for unknown",
                    "POST /users email validation", "POST /users creates and returns 201", "POST /users duplicate email -> 409",
                    "PUT /users/:id update", "PUT /users/:id field validation", "DELETE /users/:id delete", "DELETE /users/:id 404 for unknown")),
            Map.entry("auth", List.of("register user", "login returns JWT", "protected route rejects no token", "expired token -> 401", "password is hashed", "refresh token")),
            Map.entry("shop", List.of("catalog page", "cart add/remove", "checkout validation", "orders saved", "admin CRUD", "search", "pagination", "auth", "API docs", "Docker build", "unit tests > 60%", "lint passes")),
            Map.entry("sort", List.of("bubble sort", "merge sort", "quick sort", "stable on equal keys", "empty array", "10^5 elements under 1 s")),
            Map.entry("list", List.of("add to head", "add to tail", "remove by value", "remove from empty list", "reverse", "find middle", "detect cycle", "size after operations")),
            Map.entry("bst", List.of("insert", "search existing", "search missing", "delete leaf", "delete node with two children", "in-order traversal", "height", "balanced check")),
            Map.entry("graph", List.of("BFS", "Dijkstra", "no path", "large graph performance")),
            Map.entry("sql", List.of("schema creates all tables", "foreign keys valid", "query 1: top customers", "query 2: monthly revenue", "query 3: empty categories", "index used for search")),
            Map.entry("jdbc", List.of("connects to DB", "insert product", "select by category", "transaction rollback", "prepared statements only", "connection closed")),
            Map.entry("spring", List.of("GET /api/hello returns 200", "JSON body has message", "unknown route -> 404", "app starts under 10 s")),
            Map.entry("jpa", List.of("entities are mapped", "one-to-many relation", "repository save/find", "lazy loading works", "unique constraint", "migrations run")),
            Map.entry("security", List.of("login with valid user", "wrong password -> 401", "role ADMIN required", "CSRF disabled for API", "BCrypt passwords", "JWT filter")),
            Map.entry("docker", List.of("Dockerfile builds", "image < 300 MB", "healthcheck passes", "CI pipeline green")),
            Map.entry("micro", List.of("gateway routes", "service discovery", "orders service", "users service", "message queue", "docker compose up", "integration test", "README present")),
            Map.entry("android", List.of("activity starts", "layout for portrait", "layout for landscape", "string resources used", "no hardcoded sizes")),
            Map.entry("recycler", List.of("list renders", "item click opens details", "API call on start", "error state shown", "pull to refresh")),
            Map.entry("mobile", List.of("app builds", "login screen", "list screen", "details screen", "offline cache", "unit tests", "lint passes")),
            Map.entry("oop1", List.of("private fields", "getters/setters", "constructor validation", "toString", "equals/hashCode")),
            Map.entry("oop2", List.of("abstract class Shape", "Circle area", "Rectangle area", "polymorphic list", "interface Comparable")),
            Map.entry("coll", List.of("ArrayList vs LinkedList", "HashMap counting", "generic Pair<T>", "Iterator removal", "Stream filter/map", "sorted by Comparator")),
            Map.entry("patterns", List.of("Singleton thread-safe", "Factory creates types", "Observer notifies", "Strategy switch", "Builder immutable")),
            Map.entry("library", List.of("add book", "find by author", "borrow book", "return book", "overdue fine", "save to file", "load from file", "unit tests")),
            Map.entry("junit", List.of("tests compile", "coverage > 70%", "parameterized test", "exception test", "@BeforeEach used")),
            Map.entry("mockito", List.of("repository mocked", "verify calls", "argument captor", "no real DB in tests", "spy used correctly")),
            Map.entry("plan", List.of("test plan document", "test cases table", "bug reports", "regression suite", "traceability matrix")));

    // ---------------------------------------------------------------- structure
    private void run() {
        db.streams.add(new Stream("st1", t("Поток SE-2023", "Stream SE-2023")));
        db.streams.add(new Stream("st2", t("Поток CS-2024", "Stream CS-2024")));
        db.groups.addAll(List.of(
                new Group("g1", "IT2-2309", "st1"), new Group("g2", "IT2-2310", "st1"), new Group("g3", "IT2-2311", "st1"),
                new Group("g4", "CS-2401", "st2"), new Group("g5", "CS-2402", "st2")));

        db.users.add(new User("t1", "teacher", "Kasymov Erlan", "e.kasymov@iitu.edu.kz", null));
        db.users.add(new User("t2", "teacher", "Iskakova Aliya", "a.iskakova@iitu.edu.kz", null));
        db.users.add(new User("a1", "admin", "Admin", "admin@iitu.edu.kz", null));
        Map<String, List<String>> names = new LinkedHashMap<>();
        names.put("g1", List.of("Sadykova Aigerim", "Omarov Daniyar", "Kim Viktoriya", "Li Artyom", "Akhmetova Dana", "Bekov Nurlan"));
        names.put("g2", List.of("Nurlanova Madina", "Tokayev Arman", "Abenova Saule", "Ermekov Dias", "Kairatova Asel", "Sultanov Ruslan"));
        names.put("g3", List.of("Zhakupova Aliya", "Serikov Timur", "Mukanova Zhanel", "Baimukhanov Alikhan", "Ospanova Kamila", "Iskakov Yerlan"));
        names.put("g4", List.of("Tulegenova Aruzhan", "Amanov Sanzhar", "Dzhumabaeva Togzhan", "Kuanyshev Miras", "Rakhimova Ayana", "Zhanibekov Alisher"));
        names.put("g5", List.of("Bekturova Inkar", "Kassymov Nursultan", "Omarova Dilnaz", "Seitkali Bekzat", "Yesenova Aisha", "Mamyrov Adil"));
        names.forEach((g, list) -> {
            for (int i = 0; i < list.size(); i++) {
                String n = list.get(i);
                db.users.add(new User(g + "s" + (i + 1), "student", n, n.split(" ")[1].toLowerCase() + "." + g + "@stud.iitu.edu.kz", g));
            }
        });

        // Teacher t1 teaches 4 courses to 5 groups of 2 streams; t2 teaches 3 courses.
        course("c1", "WEB", "#2F54D6", "t1", List.of("g1", "g2", "g3"), t("Веб-разработка", "Web Development"));
        course("c3", "DB", "#0E8A7E", "t1", List.of("g1", "g2"), t("Базы данных", "Databases"));
        course("c4", "JBE", "#D9480F", "t1", List.of("g4", "g5"), t("Backend-разработка на Java", "Backend Development in Java"));
        course("c5", "MOB", "#C2255C", "t1", List.of("g4"), t("Мобильная разработка", "Mobile Development"));
        course("c2", "ADS", "#8B3FD9", "t2", List.of("g1", "g2", "g3"), t("Алгоритмы и структуры данных", "Algorithms & Data Structures"));
        course("c6", "OOP", "#B08800", "t2", List.of("g4", "g5"), t("ООП на Java", "Object-Oriented Programming in Java"));
        course("c7", "QA", "#2B8A3E", "t2", List.of("g1", "g2"), t("Тестирование ПО", "Software Testing"));

        // id, course, block, type, ru, en, deadline, tests, env
        a("w1", "c1", "m1", "lab", "ЛР-1. Вёрстка страницы", "Lab 1. Page layout", "2026-10-27T23:59", "html", NODE);
        a("w2", "c1", "m1", "lab", "ЛР-2. Работа с формами", "Lab 2. Working with forms", "2026-11-10T23:59", "forms", NODE);
        a("w3", "c1", "m2", "lab", "ЛР-3. REST API на Node.js", "Lab 3. REST API on Node.js", "2026-12-08T23:59", "rest", NODE);
        a("w4", "c1", "m2", "lab", "ЛР-4. Авторизация и JWT", "Lab 4. Authentication with JWT", "2026-12-19T23:59", "auth", NODE);
        a("w5", "c1", "final", "project", "Курсовой проект «Интернет-магазин»", "Course project \"Online shop\"", "2026-12-27T23:59", "shop", NODE);

        a("b1", "c3", "m1", "lab", "ЛР-1. ER-модель и схема", "Lab 1. ER model and schema", "2026-11-02T23:59", "sql", PG);
        a("b2", "c3", "m2", "lab", "ЛР-2. JDBC и Maven", "Lab 2. JDBC with Maven", "2026-12-11T23:59", "jdbc", JAVA);
        a("b3", "c3", "final", "project", "Курсовой проект «Склад»", "Course project \"Warehouse\"", "2026-12-24T23:59", "shop", JAVA);

        a("j1", "c4", "m1", "lab", "ЛР-1. Первый REST на Spring Boot", "Lab 1. First REST with Spring Boot", "2026-10-30T23:59", "spring", SPRING);
        a("j2", "c4", "m1", "lab", "ЛР-2. Сущности JPA", "Lab 2. JPA entities", "2026-11-14T23:59", "jpa", SPRING);
        a("j3", "c4", "m2", "lab", "ЛР-3. Spring Security", "Lab 3. Spring Security", "2026-12-09T23:59", "security", SPRING);
        a("j4", "c4", "m2", "lab", "ЛР-4. Docker и CI", "Lab 4. Docker and CI", "2026-12-20T23:59", "docker", SPRING);
        a("j5", "c4", "final", "project", "Итоговый проект: микросервисы", "Final project: microservices", "2026-12-28T23:59", "micro", SPRING);

        a("mo1", "c5", "m1", "lab", "ЛР-1. Вёрстка экранов Android", "Lab 1. Android layouts", "2026-11-08T23:59", "android", ANDROID);
        a("mo2", "c5", "m2", "lab", "ЛР-2. RecyclerView и API", "Lab 2. RecyclerView and API", "2026-12-12T23:59", "recycler", ANDROID);
        a("mo3", "c5", "final", "project", "Итоговое мобильное приложение", "Final mobile app", "2026-12-26T23:59", "mobile", ANDROID);

        a("a1", "c2", "m1", "lab", "ЛР-1. Сортировки и сложность", "Lab 1. Sorting and complexity", "2026-11-05T23:59", "sort", JAVA);
        a("a2", "c2", "m2", "lab", "ЛР-2. Связный список", "Lab 2. Linked list", "2026-12-05T23:59", "list", JAVA);
        a("a3", "c2", "m2", "lab", "ЛР-3. Бинарное дерево поиска", "Lab 3. Binary search tree", "2026-12-17T23:59", "bst", JAVA);
        a("a4", "c2", "final", "quiz", "Итоговое задание: граф маршрутов", "Final task: route graph", "2026-12-25T23:59", "graph", JAVA);

        a("o1", "c6", "m1", "lab", "ЛР-1. Классы и инкапсуляция", "Lab 1. Classes and encapsulation", "2026-10-24T23:59", "oop1", JAVA);
        a("o2", "c6", "m1", "lab", "ЛР-2. Наследование и полиморфизм", "Lab 2. Inheritance and polymorphism", "2026-11-12T23:59", "oop2", JAVA);
        a("o3", "c6", "m2", "lab", "ЛР-3. Коллекции и generics", "Lab 3. Collections and generics", "2026-12-07T23:59", "coll", JAVA);
        a("o4", "c6", "m2", "lab", "ЛР-4. Паттерны проектирования", "Lab 4. Design patterns", "2026-12-18T23:59", "patterns", JAVA);
        a("o5", "c6", "final", "project", "Проект «Библиотека»", "Project \"Library system\"", "2026-12-27T23:59", "library", JAVA);

        a("q1", "c7", "m1", "lab", "ЛР-1. Unit-тесты на JUnit", "Lab 1. Unit tests with JUnit", "2026-11-06T23:59", "junit", JAVA);
        a("q2", "c7", "m2", "lab", "ЛР-2. Моки и Mockito", "Lab 2. Mocking with Mockito", "2026-12-10T23:59", "mockito", JAVA);
        a("q3", "c7", "final", "project", "Тест-план для проекта", "Test plan for a project", "2026-12-23T23:59", "plan", JAVA);

        generateSubmissions();
        demoStudentStory();
    }

    private void course(String id, String code, String color, String teacher, List<String> groups, L10n title) {
        db.courses.add(new Course(id, code, color, teacher, groups, title));
        db.blocks.add(new Block(id + "-m1", id, 1, "m1"));
        db.blocks.add(new Block(id + "-m2", id, 2, "m2"));
        db.blocks.add(new Block(id + "-final", id, 3, "final"));
    }

    private void a(String id, String courseId, String block, String type, String ru, String en, String deadline, String tests, Env env) {
        Course c = db.course(courseId).orElseThrow();
        boolean project = !type.equals("lab");
        db.assignments.add(new Assignment(id, courseId, courseId + "-" + block, type, t(ru, en),
                t("Описание задания см. в силлабусе курса. Проект проверяется автоматически в изолированном контейнере.",
                  "See the course syllabus for details. The project is checked automatically in an isolated container."),
                at(deadline), env, project ? new Limits(300, 1024, 2, false) : new Limits(120, 512, 1, false),
                project ? 10 : 5, TESTS.get(tests), c.groupIds(), "ZIP ≤ 50 MB / Git", at("2026-09-15T09:00")));
    }

    // ---------------------------------------------------------------- submissions
    private void add(Assignment a, String studentId, int attempt, Instant when, double quality, boolean graded) {
        CheckResult r = quality < 0 ? ResultGenerator.buildError(a, rnd) : ResultGenerator.make(a, quality, rnd, false);
        Source src = rnd.nextBoolean()
                ? Source.zip(a.id() + "-v" + attempt + ".zip", 800 + rnd.nextInt(3000), null)
                : Source.git("https://github.com/student/" + a.id());
        Submission s = new Submission(db.nextSubmissionId(), a.id(), studentId, attempt, when, src, "");
        s.status = "done";
        s.stage = "report";
        s.result = r;
        if (graded && "ok".equals(r.verdict())) {
            double ratio = (double) r.testsPassed() / r.testsTotal();
            int score = (int) Math.min(100, Math.round(55 + ratio * 40 + rnd.nextDouble() * 6));
            String teacher = db.course(a.courseId()).orElseThrow().teacherId();
            s.grade = new Grade(score, ratio == 1 ? "Отличная работа." : "Хорошо, но есть непройденные тесты — посмотрите отчёт.", teacher, when.plus(1, ChronoUnit.DAYS));
        }
        db.submissions.add(s);
    }

    private void generateSubmissions() {
        Instant now = Instant.now();
        for (Assignment a : db.assignments) {
            boolean closed = a.deadline().isBefore(now);
            double daysOpen = (a.deadline().toEpochMilli() - now.toEpochMilli()) / 864e5;
            for (User st : db.students()) {
                if (!a.groupIds().contains(st.groupId()) || st.id().equals("g1s1")) continue;
                if (a.blockId().endsWith("final") && rnd.nextDouble() > 0.25) continue;
                if (!closed && daysOpen > 10 && rnd.nextDouble() > 0.3) continue;
                if (rnd.nextDouble() < (closed ? 0.08 : 0.3)) continue;
                int attempts = 1 + rnd.nextInt(3);
                long end = Math.min(a.deadline().toEpochMilli(), now.toEpochMilli());
                for (int k = 1; k <= attempts; k++) {
                    Instant when = Instant.ofEpochMilli((long) (end - (attempts - k + 1) * 864e5 * (1 + rnd.nextDouble() * 2)));
                    double q = k == 1 && rnd.nextDouble() < 0.2 ? -1 : 0.45 + rnd.nextDouble() * 0.55;
                    boolean last = k == attempts;
                    add(a, st.id(), k, when, q, last && (closed || rnd.nextDouble() < 0.35));
                }
            }
        }
    }

    /** Hand-written story for the demo student Sadykova Aigerim (matches the Figma prototype). */
    private void demoStudentStory() {
        String me = "g1s1";
        add(db.assignment("w1").orElseThrow(), me, 1, at("2026-10-26T18:10"), 0.95, true);
        add(db.assignment("w2").orElseThrow(), me, 1, at("2026-11-09T20:41"), 1, true);
        add(db.assignment("w3").orElseThrow(), me, 1, at("2026-11-28T19:40"), -1, false);
        add(db.assignment("w3").orElseThrow(), me, 2, at("2026-12-01T22:05"), 0.5, false);
        add(db.assignment("a1").orElseThrow(), me, 1, at("2026-11-04T17:00"), 0.85, true);
        add(db.assignment("a2").orElseThrow(), me, 1, at("2026-12-02T21:30"), -1, false);
        add(db.assignment("b1").orElseThrow(), me, 1, at("2026-11-01T15:20"), 0.9, true);
        add(db.assignment("b2").orElseThrow(), me, 1, at("2026-12-02T11:15"), 0.8, false);
        add(db.assignment("q1").orElseThrow(), me, 1, at("2026-11-05T13:00"), 0.9, true);
    }
}
