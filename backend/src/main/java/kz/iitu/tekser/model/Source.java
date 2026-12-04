package kz.iitu.tekser.model;

/** What the student submitted. type: zip | git. */
public record Source(String type, String name, String url, Integer sizeKb, String path) {
    public static Source zip(String name, int sizeKb, String path) { return new Source("zip", name, null, sizeKb, path); }
    public static Source git(String url) { return new Source("git", null, url, null, null); }
}
