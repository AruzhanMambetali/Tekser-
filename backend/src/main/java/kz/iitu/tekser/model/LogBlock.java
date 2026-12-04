package kz.iitu.tekser.model;

import java.util.List;

public record LogBlock(String stage, String cmd, List<String> lines) {}
