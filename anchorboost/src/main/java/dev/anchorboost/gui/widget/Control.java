package dev.anchorboost.gui.widget;

import com.mojang.blaze3d.platform.cursor.CursorType;
import com.mojang.blaze3d.platform.cursor.CursorTypes;
import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import dev.anchorboost.util.Colors;
import dev.anchorboost.util.Smooth;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.narration.NarrationElementOutput;
import net.minecraft.network.chat.Component;
import net.minecraft.util.Util;

/**
 * Base for the menu's controls. Building on the game's own widget gives every control keyboard focus,
 * narration, and the usual click sound.
 */
public abstract class Control extends AbstractWidget {
    private final Smooth hover = new Smooth(0, 35);
    private int visibleTop = Integer.MIN_VALUE;
    private int visibleBottom = Integer.MAX_VALUE;

    protected Control(Component label, int width, int height) {
        super(0, 0, width, height, label);
    }

    /** @param glow how strongly to show the mouse is over it, from 0 to 1 */
    protected abstract void draw(Painter painter, float glow, long now);

    /** Shows that the keyboard is on this control. */
    protected void drawFocus(Painter painter) {
        painter.round(-3, -3, width + 6, height + 6, cornerRadius() + 3, Theme.CYAN);
        painter.round(-2, -2, width + 4, height + 4, cornerRadius() + 2, Theme.BASE);
    }

    /** Corner radius of the focus outline. */
    protected float cornerRadius() {
        return 4;
    }

    /** Inside a scrolling page, only the part between these lines reacts to the mouse. */
    public void limitTo(int top, int bottom) {
        visibleTop = top;
        visibleBottom = bottom;
    }

    @Override
    public boolean isMouseOver(double x, double y) {
        return y >= visibleTop && y < visibleBottom && super.isMouseOver(x, y);
    }

    @Override
    protected final void renderWidget(GuiGraphics graphics, int mouseX, int mouseY, float delta) {
        long now = Util.getMillis();
        float glow = hover.toward(isHovered() && isActive() ? 1 : 0, now);
        try (Painter painter = new Painter(graphics, getX(), getY(), 1)) {
            painter.opacity(alpha);
            if (isFocused() && Minecraft.getInstance().getLastInputType().isKeyboard()) drawFocus(painter);
            draw(painter, glow, now);
        }
        if (isHovered() && isActive()) graphics.requestCursor(cursor());
    }

    protected CursorType cursor() {
        return CursorTypes.POINTING_HAND;
    }

    protected static int lighten(int color, float amount) {
        return Colors.mix(color, 0xFFFFFFFF, amount);
    }

    /** For changes made with the keyboard. The game plays this itself for mouse clicks. */
    protected void clickSound() {
        playButtonClickSound(Minecraft.getInstance().getSoundManager());
    }

    /** Reads out a control's name with its current value. */
    protected static Component withValue(Component label, Component value) {
        return Component.translatable("anchorboost.narration.value", label, value);
    }

    @Override
    protected void updateWidgetNarration(NarrationElementOutput output) {
        defaultButtonNarrationText(output);
    }
}
