package kz.iitu.tekser.model;

import java.time.Instant;

public record Grade(int score, String comment, String by, Instant at) {}
