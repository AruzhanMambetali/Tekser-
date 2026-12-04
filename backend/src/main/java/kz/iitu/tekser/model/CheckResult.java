package kz.iitu.tekser.model;

import java.util.List;

/** Full result of a check. verdict: ok | build_error | timeout. */
public record CheckResult(String verdict, int testsPassed, int testsTotal, List<TestCase> tests,
                          BuildInfo build, RunInfo run, Metrics metrics, List<LogBlock> logs) {}
