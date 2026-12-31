package dev.anchorboost.util;

import java.util.Locale;

/** Small ARGB helpers shared by the HUD and the menus. */
public final class Colors {
    private static final int DARK = 0xFF000000;
    private static final int WHITE = 0xFFFFFFFF;

    private Colors() {}

    /** Returns the color as "#RRGGBB", or the fallback if the text isn't a color. */
    public static String normalizeHex(String text, String fallback) {
        if (text == null) return fallback;
        String hex = text.strip().toUpperCase(Locale.ROOT);
        if (!hex.startsWith("#")) hex = "#" + hex;
        return hex.matches("#[0-9A-F]{6}") ? hex : fallback;
    }

    /** Opaque ARGB for a "#RRGGBB" string that already went through {@link #normalizeHex}. */
    public static int parse(String hex) {
        return 0xFF000000 | Integer.parseInt(hex.substring(1), 16);
    }

    public static String toHex(int color) {
        return String.format(Locale.ROOT, "#%06X", color & 0xFFFFFF);
    }

    /** Scales the color's own alpha by {@code amount} (0 to 1). */
    public static int fade(int color, float amount) {
        int alpha = Math.round((color >>> 24) * Math.clamp(amount, 0f, 1f));
        return alpha << 24 | color & 0xFFFFFF;
    }

    public static int mix(int from, int to, float amount) {
        float t = Math.clamp(amount, 0f, 1f);
        int a = channel(from, to, t, 24);
        int r = channel(from, to, t, 16);
        int g = channel(from, to, t, 8);
        int b = channel(from, to, t, 0);
        return a << 24 | r << 16 | g << 8 | b;
    }

    private static int channel(int from, int to, float t, int shift) {
        int start = from >>> shift & 0xFF;
        int end = to >>> shift & 0xFF;
        return Math.round(start + (end - start) * t);
    }

    /** Dark or white, whichever reads better on top of {@code background}. */
    public static int readableOn(int background) {
        return contrast(DARK, background) >= contrast(WHITE, background) ? DARK : WHITE;
    }

    /** WCAG contrast ratio, from 1 (same color) to 21 (black on white). */
    public static double contrast(int a, int b) {
        double la = luminance(a);
        double lb = luminance(b);
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    }

    /** Relative luminance from 0 (black) to 1 (white), as defined by WCAG. */
    public static double luminance(int color) {
        return 0.2126 * linear(color >> 16 & 0xFF) + 0.7152 * linear(color >> 8 & 0xFF) + 0.0722 * linear(color & 0xFF);
    }

    private static double linear(int channel) {
        double c = channel / 255.0;
        return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }

    /** Opaque color for a hue from 0 to 1, tuned to stay bright on a dark background. */
    public static int fromHue(float hue) {
        float h = (hue - (float) Math.floor(hue)) * 6;
        float saturation = 0.82f;
        float value = 0.97f;
        float low = value * (1 - saturation);
        float rising = low + (value - low) * (h - (float) Math.floor(h));
        float falling = value - (value - low) * (h - (float) Math.floor(h));
        return switch ((int) h) {
            case 0 -> rgb(value, rising, low);
            case 1 -> rgb(falling, value, low);
            case 2 -> rgb(low, value, rising);
            case 3 -> rgb(low, falling, value);
            case 4 -> rgb(rising, low, value);
            default -> rgb(value, low, falling);
        };
    }

    /** Hue from 0 to 1, or -1 for greys, which have none. */
    public static float hueOf(int color) {
        int r = color >> 16 & 0xFF;
        int g = color >> 8 & 0xFF;
        int b = color & 0xFF;
        int max = Math.max(r, Math.max(g, b));
        int range = max - Math.min(r, Math.min(g, b));
        if (range < 8) return -1;
        float hue;
        if (max == r) hue = (g - b) / (float) range;
        else if (max == g) hue = 2 + (b - r) / (float) range;
        else hue = 4 + (r - g) / (float) range;
        hue /= 6;
        return hue < 0 ? hue + 1 : hue;
    }

    private static int rgb(float r, float g, float b) {
        return 0xFF000000 | Math.round(r * 255) << 16 | Math.round(g * 255) << 8 | Math.round(b * 255);
    }
}
