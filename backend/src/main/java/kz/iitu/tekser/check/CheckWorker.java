package kz.iitu.tekser.check;

import jakarta.annotation.PreDestroy;
import kz.iitu.tekser.model.Assignment;
import kz.iitu.tekser.model.CheckResult;
import kz.iitu.tekser.model.Submission;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Random;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Check pipeline: queue -> worker -> sandbox -> tests -> metrics -> report.
 * Here the queue is in-process (a thread pool); in the target architecture it is Redis and
 * workers are separate containers.
 */
@Component
public class CheckWorker {

    public static final List<String> STAGES = List.of("queued", "prepare", "build", "run", "test", "metrics", "report");

    private final ExecutorService pool;
    private final ConcurrentLinkedDeque<String> waiting = new ConcurrentLinkedDeque<>();
    private final AtomicInteger active = new AtomicInteger();
    private final long stageMs;
    private final Random rnd = new Random();

    public CheckWorker(@Value("${tekser.stage-ms:1400}") long stageMs, @Value("${tekser.workers:2}") int workers) {
        this.stageMs = stageMs;
        this.pool = Executors.newFixedThreadPool(workers);
    }

    public void enqueue(Submission s, Assignment a) {
        s.status = "queued";
        s.stage = "queued";
        waiting.add(s.id);
        pool.submit(() -> process(s, a));
    }

    /** 1-based position in the queue, or null if the job is already running / finished. */
    public Integer queuePosition(String submissionId) {
        List<String> list = new ArrayList<>(waiting);
        int i = list.indexOf(submissionId);
        return i < 0 ? null : i + 1;
    }

    public int queued() { return waiting.size(); }
    public int active() { return active.get(); }

    private void process(Submission s, Assignment a) {
        waiting.remove(s.id);
        active.incrementAndGet();
        try {
            s.status = "running";
            s.startedAt = Instant.now();
            // Demo hooks: a source containing "fail" breaks the build, "slow" exceeds the time limit.
            String src = (s.source.url() != null ? s.source.url() : String.valueOf(s.source.name())).toLowerCase(Locale.ROOT);
            CheckResult result = src.contains("fail")
                    ? ResultGenerator.buildError(a, rnd)
                    : ResultGenerator.make(a, Math.min(0.9, 0.5 + s.attempt * 0.1), rnd, src.contains("slow"));
            for (String stage : STAGES.subList(1, STAGES.size())) {
                s.stage = stage;
                Thread.sleep(stageMs);
                if (stage.equals("build") && "build_error".equals(result.verdict())) break;
            }
            s.result = result;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } finally {
            s.status = "done";
            s.stage = "report";
            s.finishedAt = Instant.now();
            active.decrementAndGet();
        }
    }

    @PreDestroy
    void shutdown() { pool.shutdownNow(); }
}
