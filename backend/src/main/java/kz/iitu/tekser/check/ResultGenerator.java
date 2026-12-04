package kz.iitu.tekser.check;

import kz.iitu.tekser.model.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * SIMULATED sandbox for the RK2 prototype: produces a realistic check result without running code.
 * The DockerRunner (next milestone, DevOps part) replaces this class with
 * {@code docker run --network none --memory <mem> --cpus <cpu> <image> <commands>}.
 */
public final class ResultGenerator {

    private ResultGenerator() {}

    public static CheckResult buildError(Assignment a, Random rnd) {
        boolean java = a.env().image().startsWith("maven");
        String err = java
                ? "[ERROR] /src/main/java/App.java:[42,17] cannot find symbol: method getEmail()"
                : "npm ERR! SyntaxError: Unexpected token '}' (routes/users.js:42)";
        return new CheckResult("build_error", 0, a.testNames().size(), List.of(),
                new BuildInfo(false, 9 + rnd.nextInt(20), err),
                new RunInfo(false, null), null,
                List.of(new LogBlock("prepare", "docker pull " + a.env().image(), List.of("Pulling image…", "Status: up to date")),
                        new LogBlock("build", a.env().build(), List.of("Installing dependencies…", err, "Build failed with exit code 1"))));
    }

    /** @param quality probability (0..1) that each test passes */
    public static CheckResult make(Assignment a, double quality, Random rnd, boolean forceTimeout) {
        List<TestCase> tests = new ArrayList<>();
        for (String name : a.testNames()) {
            boolean ok = rnd.nextDouble() < quality;
            int ms = 20 + rnd.nextInt(120);
            if (ok) {
                tests.add(new TestCase(name, true, ms, null, null, null));
            } else if (name.contains("404")) {
                tests.add(new TestCase(name, false, ms, "404 Not Found", "200 OK", "Returns an empty object instead of an error"));
            } else if (name.contains("201")) {
                tests.add(new TestCase(name, false, ms, "201 Created", "500 Internal Server Error",
                        "TypeError: Cannot read properties of undefined (reading 'email') — routes/users.js:42"));
            } else {
                tests.add(new TestCase(name, false, ms, "assertion passes", "assertion failed", "AssertionError in \"" + name + "\""));
            }
        }
        int passed = (int) tests.stream().filter(TestCase::ok).count();
        boolean timeout = forceTimeout || rnd.nextDouble() < 0.04;
        Limits l = a.limits();
        double timeSec = timeout ? l.timeSec() : Math.round((1.5 + rnd.nextDouble() * 3) * 10) / 10.0;
        int memMb = 110 + rnd.nextInt(120);

        List<String> testLog = new ArrayList<>();
        for (TestCase t : tests) testLog.add((t.ok() ? "✓ " : "✗ ") + t.name() + " (" + t.ms() + " ms)");
        testLog.add(passed + " passing, " + (tests.size() - passed) + " failing");

        Env e = a.env();
        return new CheckResult(timeout ? "timeout" : "ok", passed, tests.size(), tests,
                new BuildInfo(true, 20 + rnd.nextInt(30), null),
                new RunInfo(true, e.port()),
                new Metrics(timeSec, memMb, 15 + rnd.nextInt(60), l, timeout),
                List.of(
                        new LogBlock("prepare", "docker pull " + e.image(), List.of("Pulling image…", "Status: image is up to date",
                                "Limits: cpu=" + l.cpu() + " mem=" + l.memMb() + "m network=" + (l.network() ? "on" : "none"))),
                        new LogBlock("build", e.build(), List.of("Installing dependencies…", "Resolved 214 packages", "Build finished with exit code 0")),
                        new LogBlock("run", e.run(), List.of("Starting application…", e.port() != null ? "Listening on port " + e.port() : "Application started")),
                        new LogBlock("test", e.test(), testLog)));
    }
}
