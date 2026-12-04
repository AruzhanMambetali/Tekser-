package kz.iitu.tekser.model;

/** Result of one autotest. expected/actual/message are filled only for failed tests. */
public record TestCase(String name, boolean ok, int ms, String expected, String actual, String message) {}
