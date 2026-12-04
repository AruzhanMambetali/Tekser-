package kz.iitu.tekser.model;

/** Block of assignments inside a course. kind: m1 (before RK1) | m2 (before RK2) | final. */
public record Block(String id, String courseId, int order, String kind) {}
