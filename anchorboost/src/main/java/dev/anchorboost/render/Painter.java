package dev.anchorboost.render;

import dev.anchorboost.util.Colors;
import java.util.ArrayList;
import java.util.List;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;
import org.joml.Matrix3x2fStack;

/**
 * Draws on whole screen pixels, so edges, corners, and text stay sharp at every GUI scale.
 *
 * <p>Coordinates are in design units from the given corner. One unit is one GUI pixel at a scale of 1.
 * Use it in a try block: closing it restores the pose.
 */
public final class Painter implements AutoCloseable {
    private final GuiGraphics graphics;
    private final float unit;
    private float opacity = 1;
    private boolean pixelFont;

    public Painter(GuiGraphics graphics, float left, float top, float scale) {
        this.graphics = graphics;
        int guiScale = guiScale();
        this.unit = guiScale * scale;
        Matrix3x2fStack pose = graphics.pose();
        pose.pushMatrix();
        pose.translate((float) Math.round(left * guiScale) / guiScale, (float) Math.round(top * guiScale) / guiScale);
        pose.scale(1f / guiScale);
    }

    @Override
    public void close() {
        graphics.pose().popMatrix();
    }

    /** Applies to everything drawn after this, except items. */
    public Painter opacity(float opacity) {
        this.opacity = opacity;
        return this;
    }

    /** Switches text to Minecraft's own font. */
    public Painter pixelFont(boolean pixelFont) {
        this.pixelFont = pixelFont;
        return this;
    }

    public void rect(float x, float y, float width, float height, int color) {
        fill(px(x), px(y), px(x + width), px(y + height), faded(color));
    }

    /** A line one screen pixel high, or two on large GUI scales. */
    public void line(float x, float y, float width, int color) {
        int top = px(y);
        fill(px(x), top, px(x + width), top + Math.max(1, Math.round(unit / 3)), faded(color));
    }

    /** A thin rectangular outline. */
    public void frame(float x, float y, float width, float height, int color) {
        int thick = Math.max(1, Math.round(unit / 3));
        int x0 = px(x);
        int y0 = px(y);
        int x1 = px(x + width);
        int y1 = px(y + height);
        int shade = faded(color);
        fill(x0, y0, x1, y0 + thick, shade);
        fill(x0, y1 - thick, x1, y1, shade);
        fill(x0, y0 + thick, x0 + thick, y1 - thick, shade);
        fill(x1 - thick, y0 + thick, x1, y1 - thick, shade);
    }

    public void gradient(float x, float y, float width, float height, int topColor, int bottomColor) {
        graphics.fillGradient(px(x), px(y), px(x + width), px(y + height), faded(topColor), faded(bottomColor));
    }

    public void round(float x, float y, float width, float height, float radius, int color) {
        round(x, y, width, height, radius, true, true, color);
    }

    /** A rectangle with only its left or right corners rounded, when one of the flags is off. */
    public void round(float x, float y, float width, float height, float radius, boolean left, boolean right, int color) {
        int x0 = px(x);
        int y0 = px(y);
        int x1 = px(x + width);
        int y1 = px(y + height);
        int r = Math.min(px(radius), Math.min(x1 - x0, y1 - y0) / 2);
        int shade = faded(color);
        if (r < 1) {
            fill(x0, y0, x1, y1, shade);
            return;
        }
        int inLeft = left ? x0 + r : x0;
        int inRight = right ? x1 - r : x1;
        fill(inLeft, y0, inRight, y1, shade);
        Identifier disc = Shapes.disc(r);
        if (left) {
            fill(x0, y0 + r, inLeft, y1 - r, shade);
            corner(disc, r, x0, y0, 0, 0, shade);
            corner(disc, r, x0, y1 - r, 0, r, shade);
        }
        if (right) {
            fill(inRight, y0 + r, x1, y1 - r, shade);
            corner(disc, r, inRight, y0, r, 0, shade);
            corner(disc, r, inRight, y1 - r, r, r, shade);
        }
    }

    public void disc(float centerX, float centerY, float radius, int color) {
        int r = Math.max(1, px(radius));
        graphics.blit(RenderPipelines.GUI_TEXTURED, Shapes.disc(r), px(centerX) - r, px(centerY) - r,
                0, 0, r * 2, r * 2, r * 2, r * 2, faded(color));
    }

    /** The AnchorBoost mark. */
    public void mark(float x, float y, float size, int color) {
        int side = px(size);
        graphics.blit(RenderPipelines.GUI_TEXTURED, Shapes.mark(side), px(x), px(y), 0, 0, side, side, side, side, faded(color));
    }

    /** Items can't fade, so they are skipped while everything around them is mostly transparent. */
    public void item(ItemStack stack, float x, float y, float size) {
        if (opacity < 0.5f) return;
        Matrix3x2fStack pose = graphics.pose();
        pose.pushMatrix();
        pose.translate(px(x), px(y));
        pose.scale((px(x + size) - px(x)) / 16f);
        graphics.renderFakeItem(stack, 0, 0);
        pose.popMatrix();
    }

    /** @param baseline where the bottom of the capitals sits */
    public void text(Typeface face, float size, String text, float x, float baseline, int color) {
        int shade = faded(color);
        if (shade >>> 24 < 4) return;
        if (usesPixelFont(face, text)) {
            int zoom = pixelFontZoom(size, unit);
            // Its capitals are 7 pixels high. Center them where the other font's would be.
            float middle = (baseline - size * Typeface.CAP_HEIGHT / 2) * unit;
            Matrix3x2fStack pose = graphics.pose();
            pose.pushMatrix();
            pose.translate(px(x), Math.round(middle - 3.5f * zoom));
            pose.scale(zoom);
            graphics.drawString(Minecraft.getInstance().font, text, 0, 0, shade, false);
            pose.popMatrix();
        } else {
            face.draw(graphics, text, px(x), px(baseline), Math.round(size * unit), shade);
        }
    }

    public void centeredText(Typeface face, float size, String text, float centerX, float baseline, int color) {
        text(face, size, text, centerX - width(face, size, text) / 2, baseline, color);
    }

    /** Width in design units. */
    public float width(Typeface face, float size, String text) {
        return measure(face, size, text, unit, pixelFont);
    }

    /** The baseline that centers capitals and digits on this height. */
    public float middle(float centerY, float size) {
        return centerY + size * Typeface.CAP_HEIGHT / 2;
    }

    /** Width in GUI pixels, for layout before anything is drawn. */
    public static float measure(Typeface face, float size, String text) {
        return measure(face, size, text, guiScale(), false);
    }

    /** Splits text into lines that fit, breaking at spaces. */
    public static List<String> wrap(Typeface face, float size, String text, float width) {
        List<String> lines = new ArrayList<>();
        StringBuilder line = new StringBuilder();
        for (String word : text.split(" ")) {
            String longer = line.isEmpty() ? word : line + " " + word;
            if (!line.isEmpty() && measure(face, size, longer) > width) {
                lines.add(line.toString());
                line.setLength(0);
                line.append(word);
            } else {
                line.setLength(0);
                line.append(longer);
            }
        }
        if (!line.isEmpty()) lines.add(line.toString());
        return lines;
    }

    /** Shortens text with an ellipsis if it's wider than this. */
    public static String fit(Typeface face, float size, String text, float width) {
        if (measure(face, size, text) <= width) return text;
        int end = text.length();
        while (end > 1 && measure(face, size, text.substring(0, end).stripTrailing() + "…") > width) {
            end = text.offsetByCodePoints(end, -1);
        }
        return text.substring(0, end).stripTrailing() + "…";
    }

    private static float measure(Typeface face, float size, String text, float unit, boolean pixelFont) {
        if (pixelFont || !face.covers(text)) {
            return Minecraft.getInstance().font.width(text) * pixelFontZoom(size, unit) / unit;
        }
        return face.width(text, Math.round(size * unit)) / unit;
    }

    private boolean usesPixelFont(Typeface face, String text) {
        return pixelFont || !face.covers(text);
    }

    /** Minecraft's font only looks right at whole multiples of its size. */
    private static int pixelFontZoom(float size, float unit) {
        return Math.max(1, Math.round(size * unit / 10));
    }

    private void corner(Identifier disc, int r, int x, int y, int u, int v, int color) {
        graphics.blit(RenderPipelines.GUI_TEXTURED, disc, x, y, u, v, r, r, r * 2, r * 2, color);
    }

    private void fill(int x0, int y0, int x1, int y1, int color) {
        if (x1 > x0 && y1 > y0) graphics.fill(x0, y0, x1, y1, color);
    }

    private int faded(int color) {
        return opacity >= 1 ? color : Colors.fade(color, opacity);
    }

    private int px(float units) {
        return Math.round(units * unit);
    }

    private static int guiScale() {
        return Math.max(1, Minecraft.getInstance().getWindow().getGuiScale());
    }
}
