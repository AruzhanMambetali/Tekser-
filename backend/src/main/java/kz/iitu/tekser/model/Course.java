package kz.iitu.tekser.model;

import java.util.List;

/** A course (предмет) taught by one teacher to one or more groups. */
public record Course(String id, String code, String color, String teacherId, List<String> groupIds, L10n title) {}
