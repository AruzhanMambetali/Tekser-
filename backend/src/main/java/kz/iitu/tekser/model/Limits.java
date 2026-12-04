package kz.iitu.tekser.model;

/** Sandbox limits for one check. */
public record Limits(int timeSec, int memMb, double cpu, boolean network) {}
