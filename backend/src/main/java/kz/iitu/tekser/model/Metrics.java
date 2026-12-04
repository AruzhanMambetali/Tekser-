package kz.iitu.tekser.model;

public record Metrics(double timeSec, int memMb, int cpuPct, Limits limits, boolean limitExceeded) {}
