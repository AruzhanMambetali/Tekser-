package kz.iitu.tekser.model;

import java.time.Instant;

/**
 * One attempt of a student. Mutable fields are updated by the CheckWorker while the check runs.
 * status: queued | running | done. stage: queued | prepare | build | run | test | metrics | report.
 */
public class Submission {
    public final String id;
    public final String assignmentId;
    public final String studentId;
    public final int attempt;
    public final Instant createdAt;
    public final Source source;
    public final String comment;

    public volatile String status = "queued";
    public volatile String stage = "queued";
    public volatile CheckResult result;
    public volatile Grade grade;
    public volatile Instant startedAt;
    public volatile Instant finishedAt;

    public Submission(String id, String assignmentId, String studentId, int attempt, Instant createdAt, Source source, String comment) {
        this.id = id;
        this.assignmentId = assignmentId;
        this.studentId = studentId;
        this.attempt = attempt;
        this.createdAt = createdAt;
        this.source = source;
        this.comment = comment;
    }

    public boolean isDone() { return "done".equals(status); }
}
