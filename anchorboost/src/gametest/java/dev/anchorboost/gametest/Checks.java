package dev.anchorboost.gametest;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Logs every check and fails at the end, so one run shows everything that's wrong. */
final class Checks {
    private static final Logger LOGGER = LoggerFactory.getLogger("AnchorBoost tests");

    private final String group;
    private final List<String> failures = new ArrayList<>();
    private int count;

    Checks(String group) {
        this.group = group;
    }

    /** Runs everything unless a list was given, like -Danchorboost.tests=Anchors,HUD. */
    static boolean wanted(String group) {
        String only = System.getProperty("anchorboost.tests", "");
        return only.isBlank() || List.of(only.split(",")).contains(group);
    }

    void that(String what, boolean ok) {
        count++;
        if (ok) {
            LOGGER.info("[{}] ok: {}", group, what);
        } else {
            LOGGER.error("[{}] FAILED: {}", group, what);
            failures.add(what);
        }
    }

    void equal(String what, Object expected, Object actual) {
        boolean ok = Objects.equals(expected, actual);
        that(ok ? what : what + " (expected " + expected + ", got " + actual + ")", ok);
    }

    void finish() {
        LOGGER.info("[{}] {} checks, {} failed", group, count, failures.size());
        if (!failures.isEmpty()) throw new AssertionError(group + ": " + String.join("; ", failures));
    }
}
