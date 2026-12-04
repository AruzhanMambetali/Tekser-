package kz.iitu.tekser.store;

import kz.iitu.tekser.model.*;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * In-memory storage for the prototype. Data hierarchy:
 * Stream -> Group -> Course -> Block -> Assignment -> Submission (attempt).
 * Next milestone: the same lists become PostgreSQL tables (Spring Data JPA repositories).
 */
@Component
public class DataStore {

    public final List<Stream> streams = new CopyOnWriteArrayList<>();
    public final List<Group> groups = new CopyOnWriteArrayList<>();
    public final List<User> users = new CopyOnWriteArrayList<>();
    public final List<Course> courses = new CopyOnWriteArrayList<>();
    public final List<Block> blocks = new CopyOnWriteArrayList<>();
    public final List<Assignment> assignments = new CopyOnWriteArrayList<>();
    public final List<Submission> submissions = new CopyOnWriteArrayList<>();

    private final AtomicInteger submissionCounter = new AtomicInteger();

    public DataStore() {
        DemoData.load(this);
    }

    public String nextSubmissionId() { return "sub" + submissionCounter.incrementAndGet(); }

    public Optional<User> user(String id) { return users.stream().filter(u -> u.id().equals(id)).findFirst(); }
    public Optional<Group> group(String id) { return groups.stream().filter(g -> g.id().equals(id)).findFirst(); }
    public Optional<Course> course(String id) { return courses.stream().filter(c -> c.id().equals(id)).findFirst(); }
    public Optional<Block> block(String id) { return blocks.stream().filter(b -> b.id().equals(id)).findFirst(); }
    public Optional<Assignment> assignment(String id) { return assignments.stream().filter(a -> a.id().equals(id)).findFirst(); }
    public Optional<Submission> submission(String id) { return submissions.stream().filter(s -> s.id.equals(id)).findFirst(); }

    public String groupName(String id) { return group(id).map(Group::name).orElse(null); }

    /** All attempts of a student for an assignment, newest first. */
    public List<Submission> attempts(String assignmentId, String studentId) {
        return submissions.stream()
                .filter(s -> s.assignmentId.equals(assignmentId) && s.studentId.equals(studentId))
                .sorted(Comparator.comparingInt((Submission s) -> s.attempt).reversed())
                .toList();
    }

    public Submission latest(String assignmentId, String studentId) {
        List<Submission> list = attempts(assignmentId, studentId);
        return list.isEmpty() ? null : list.get(0);
    }

    public List<User> students() { return users.stream().filter(User::isStudent).toList(); }
}
