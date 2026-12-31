package dev.anchorboost.util;

/**
 * A number that glides toward its target. The speed doesn't depend on frame rate, and asking for a new
 * target never delays anything else: only the drawing eases.
 */
public final class Smooth {
    private final float halfLifeMs;
    private float value;
    private long lastMs = -1;

    /** @param halfLifeMs how long it takes to cover half of the remaining distance */
    public Smooth(float start, float halfLifeMs) {
        this.value = start;
        this.halfLifeMs = halfLifeMs;
    }

    public float toward(float target, long nowMs) {
        float elapsed = lastMs < 0 ? 0 : nowMs - lastMs;
        lastMs = nowMs;
        value = target + (value - target) * (float) Math.pow(0.5, elapsed / halfLifeMs);
        if (Math.abs(value - target) < 0.002f) value = target;
        return value;
    }

    public void jumpTo(float target) {
        value = target;
        lastMs = -1;
    }

    public float value() {
        return value;
    }
}
