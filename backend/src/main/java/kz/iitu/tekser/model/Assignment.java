package kz.iitu.tekser.model;

import java.time.Instant;
import java.util.List;

public record Assignment(
        String id, String courseId, String blockId, String type, L10n title, L10n description,
        Instant deadline, Env env, Limits limits, int maxAttempts, List<String> testNames,
        List<String> groupIds, String format, Instant createdAt) {}
