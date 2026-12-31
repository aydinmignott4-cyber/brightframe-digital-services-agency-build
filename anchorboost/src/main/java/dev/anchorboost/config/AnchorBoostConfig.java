package dev.anchorboost.config;

import dev.anchorboost.hud.HudPlacement;
import dev.anchorboost.util.Colors;

/**
 * Everything a player can change, as plain data. {@link ConfigStore} reads and writes it, and the
 * settings menu edits it directly.
 */
public final class AnchorBoostConfig {
    public static final String DEFAULT_ACCENT = "#2CE5F6";
    public static final String DEFAULT_TEXT = "#FFFFFF";
    public static final int MIN_SCALE = 50;
    public static final int MAX_SCALE = 200;

    public Anchors anchors = new Anchors();
    public Hotbar hotbar = new Hotbar();
    public Hud hud = new Hud();

    /** How detonating and switching feel. */
    public static final class Anchors {
        /** Clear a detonated anchor on screen at once instead of waiting for the server. */
        public boolean instantClear = true;
        /** Skip the lower-and-raise hand animation for anchors and glowstone. */
        public boolean steadyHand = true;
    }

    /** Slot numbers run from 1 to 9, the way players count them. 0 means "not set". */
    public static final class Hotbar {
        public int anchorSlot = 0;
        public int glowstoneSlot = 0;
        public int lastAnchorSlot = 0;
        public int lastGlowstoneSlot = 0;
        public boolean markSlots = true;
    }

    public static final class Hud {
        public boolean enabled = true;
        public Visibility visibility = Visibility.ALWAYS;
        public int scale = 100;
        public HudPlacement placement = HudPlacement.DEFAULT;
        public TextFont font = TextFont.CLEAN;
        public boolean textShadow = false;
        public String textColor = DEFAULT_TEXT;
        public String accentColor = DEFAULT_ACCENT;
        public int backgroundOpacity = 75;
        public boolean slotStrip = true;
    }

    public enum Visibility {
        ALWAYS,
        CARRYING,
        HOLDING
    }

    public enum TextFont {
        CLEAN,
        MINECRAFT
    }

    /**
     * Repairs anything a hand edit or an older version could have broken, so the rest of the mod never
     * has to check for nulls or out-of-range values.
     */
    public AnchorBoostConfig normalize() {
        if (anchors == null) anchors = new Anchors();
        if (hotbar == null) hotbar = new Hotbar();
        if (hud == null) hud = new Hud();

        hotbar.anchorSlot = slotOrUnset(hotbar.anchorSlot);
        hotbar.glowstoneSlot = slotOrUnset(hotbar.glowstoneSlot);
        hotbar.lastAnchorSlot = slotOrUnset(hotbar.lastAnchorSlot);
        hotbar.lastGlowstoneSlot = slotOrUnset(hotbar.lastGlowstoneSlot);

        if (hud.visibility == null) hud.visibility = Visibility.ALWAYS;
        if (hud.font == null) hud.font = TextFont.CLEAN;
        hud.placement = hud.placement == null ? HudPlacement.DEFAULT : hud.placement.normalize();
        hud.scale = Math.clamp(hud.scale, MIN_SCALE, MAX_SCALE);
        hud.backgroundOpacity = Math.clamp(hud.backgroundOpacity, 0, 100);
        hud.accentColor = Colors.normalizeHex(hud.accentColor, DEFAULT_ACCENT);
        hud.textColor = Colors.normalizeHex(hud.textColor, DEFAULT_TEXT);
        return this;
    }

    private static int slotOrUnset(int slot) {
        return slot >= 1 && slot <= 9 ? slot : 0;
    }
}
