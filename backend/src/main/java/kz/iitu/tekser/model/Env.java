package kz.iitu.tekser.model;

/** Docker image and commands used to check a project. */
public record Env(String image, String build, String run, String test, Integer port) {}
