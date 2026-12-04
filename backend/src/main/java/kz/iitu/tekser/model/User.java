package kz.iitu.tekser.model;

/** role: student | teacher | admin. groupId is set only for students. */
public record User(String id, String role, String name, String email, String groupId) {
    public boolean isStudent() { return "student".equals(role); }
}
