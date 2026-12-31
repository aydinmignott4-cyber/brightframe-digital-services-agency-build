package dev.anchorboost.gui.widget;

import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import dev.anchorboost.render.Typeface;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;

public final class PushButton extends Control {
    private static final float TEXT_SIZE = 9;

    private final Runnable action;
    private final boolean primary;

    /** @param primary fills it with cyan, for the one action that finishes the task */
    public PushButton(Component label, boolean primary, Runnable action) {
        super(label, (int) Math.ceil(Painter.measure(Typeface.MEDIUM, TEXT_SIZE, label.getString())) + 20, 18);
        this.action = action;
        this.primary = primary;
    }

    @Override
    protected void draw(Painter painter, float glow, long now) {
        float shown = active ? 1 : 0.4f;
        painter.opacity(alpha * shown);
        painter.round(0, 0, width, height, 4, primary ? lighten(Theme.CYAN, 0.25f * glow) : lighten(Theme.RAISED, 0.08f * glow));
        painter.centeredText(primary ? Typeface.SEMIBOLD : Typeface.MEDIUM, TEXT_SIZE, getMessage().getString(), width / 2f,
                painter.middle(height / 2f, TEXT_SIZE), primary ? Theme.ON_CYAN : Theme.TEXT);
    }

    @Override
    public void onClick(MouseButtonEvent event, boolean doubleClick) {
        action.run();
    }

    @Override
    public boolean keyPressed(KeyEvent event) {
        if (!active || !event.isSelection()) return false;
        clickSound();
        action.run();
        return true;
    }
}
