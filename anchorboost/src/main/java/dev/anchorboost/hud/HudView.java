package dev.anchorboost.hud;

import dev.anchorboost.config.AnchorBoostConfig;
import dev.anchorboost.hotbar.HotbarState;
import dev.anchorboost.hotbar.ItemStatus;
import dev.anchorboost.hotbar.SlotChooser;
import dev.anchorboost.hotbar.TrackedItem;
import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import dev.anchorboost.render.Typeface;
import dev.anchorboost.util.Colors;
import dev.anchorboost.util.Smooth;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.resources.language.I18n;

/**
 * Draws the HUD: a count and slot for each item, over a small map of the hotbar. The game, the settings
 * preview, and the editor each have their own, so their animations don't mix.
 */
public final class HudView {
    private static final float WIDTH = 117;
    private static final float PADDING = 4;
    private static final float GAP = 3;
    private static final float CELL_WIDTH = 53;
    private static final float CELL_HEIGHT = 18;
    private static final float STRIP_HEIGHT = 8;
    private static final int BACKGROUND = 0xFF0B0E15;
    private static final int FLASH_MS = 600;

    private final Smooth[] held = {new Smooth(0, 35), new Smooth(0, 35)};
    private final long[] flashedAt = {-FLASH_MS, -FLASH_MS};

    /** Size in GUI pixels. */
    public static float width(AnchorBoostConfig.Hud style) {
        return WIDTH * style.scale / 100f;
    }

    public static float height(AnchorBoostConfig.Hud style) {
        float strip = style.slotStrip ? GAP + STRIP_HEIGHT : 0;
        return (PADDING * 2 + CELL_HEIGHT + strip) * style.scale / 100f;
    }

    /** Lights up an item for a moment, to show that its key found nothing to select. */
    void flash(TrackedItem item, long now) {
        flashedAt[item.ordinal()] = now;
    }

    /** @param scale multiplies the player's own size setting */
    public void draw(GuiGraphics graphics, float left, float top, float scale, AnchorBoostConfig.Hud style,
            HotbarState hotbar, float opacity, long now) {
        int text = Colors.parse(style.textColor);
        int accent = Colors.parse(style.accentColor);
        try (Painter painter = new Painter(graphics, left, top, scale * style.scale / 100f)) {
            painter.opacity(opacity).pixelFont(style.font == AnchorBoostConfig.TextFont.MINECRAFT);
            float height = PADDING * 2 + CELL_HEIGHT + (style.slotStrip ? GAP + STRIP_HEIGHT : 0);
            painter.round(0, 0, WIDTH, height, 5, Colors.fade(BACKGROUND, style.backgroundOpacity / 100f));
            for (TrackedItem item : TrackedItem.values()) {
                float x = PADDING + item.ordinal() * (CELL_WIDTH + GAP);
                cell(painter, x, item, hotbar, text, accent, style.textShadow, now);
            }
            if (style.slotStrip) strip(painter, PADDING + CELL_HEIGHT + GAP, hotbar, accent);
        }
    }

    private void cell(Painter painter, float x, TrackedItem item, HotbarState hotbar, int text, int accent,
            boolean shadow, long now) {
        ItemStatus status = hotbar.of(item);
        float glow = held[item.ordinal()].toward(hotbar.holding(item) ? 1 : 0, now);
        if (glow > 0) painter.round(x, PADDING, CELL_WIDTH, CELL_HEIGHT, 3, Colors.fade(accent, 0.2f * glow));
        float flash = 1 - (now - flashedAt[item.ordinal()]) / (float) FLASH_MS;
        if (flash > 0) painter.round(x, PADDING, CELL_WIDTH, CELL_HEIGHT, 3, Colors.fade(Theme.WARN, 0.45f * flash));

        painter.item(item.icon, x + 1, PADDING + 1, 16);
        boolean none = status.place() == ItemStatus.Place.NOWHERE;
        if (none) painter.rect(x + 1, PADDING + 1, 16, 16, Colors.fade(BACKGROUND, 0.6f));

        float middle = PADDING + CELL_HEIGHT / 2;
        String count = status.count() < 1000 ? Integer.toString(status.count()) : status.count() / 1000 + "k+";
        write(painter, 11, count, x + 20, middle, none ? Theme.WARN : text, shadow);

        float right = x + CELL_WIDTH - 3;
        if (status.target() != SlotChooser.NONE) {
            String slot = Integer.toString(status.target() + 1);
            painter.round(right - 11, middle - 5.5f, 11, 11, 2.5f, Colors.fade(text, 0.14f));
            write(painter, 8, slot, right - 5.5f - painter.width(Typeface.SEMIBOLD, 8, slot) / 2, middle, text, shadow);
        } else {
            String where = I18n.get(switch (status.place()) {
                case OFF_HAND -> "anchorboost.hud.off_hand";
                case INVENTORY -> "anchorboost.hud.inventory";
                default -> "anchorboost.hud.none";
            });
            int color = status.offHand() ? text : Theme.WARN;
            write(painter, 8, where, right - painter.width(Typeface.SEMIBOLD, 8, where), middle, color, shadow);
        }
    }

    private static void strip(Painter painter, float y, HotbarState hotbar, int accent) {
        float gap = 1;
        float width = (WIDTH - PADDING * 2 - gap * 8) / 9;
        for (int slot = 0; slot < 9; slot++) {
            float x = PADDING + slot * (width + gap);
            boolean selected = slot == hotbar.selected();
            painter.round(x, y, width, STRIP_HEIGHT, 1.5f, selected ? accent : slotColor(hotbar, slot));
            if (selected) {
                String number = Integer.toString(slot + 1);
                painter.centeredText(Typeface.SEMIBOLD, 7.5f, number, x + width / 2,
                        painter.middle(y + STRIP_HEIGHT / 2, 7.5f), Colors.readableOn(accent));
            }
        }
    }

    private static int slotColor(HotbarState hotbar, int slot) {
        for (TrackedItem item : TrackedItem.values()) {
            if (hotbar.of(item).inSlot(slot)) return item.color;
        }
        return 0x1FFFFFFF;
    }

    private static void write(Painter painter, float size, String text, float x, float middle, int color, boolean shadow) {
        float baseline = painter.middle(middle, size);
        if (shadow) painter.text(Typeface.SEMIBOLD, size, text, x + 0.75f, baseline + 0.75f, 0xB0000000);
        painter.text(Typeface.SEMIBOLD, size, text, x, baseline, color);
    }
}
