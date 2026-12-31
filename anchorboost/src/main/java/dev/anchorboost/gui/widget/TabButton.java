package dev.anchorboost.gui.widget;

import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import dev.anchorboost.render.Typeface;
import dev.anchorboost.util.Colors;
import dev.anchorboost.util.Smooth;
import java.util.function.BooleanSupplier;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;

/** A page name in the side rail. The screen draws the highlight, because it slides between tabs. */
public final class TabButton extends Control {
    private final BooleanSupplier open;
    private final Runnable show;
    private final Smooth lit;

    public TabButton(Component label, int width, BooleanSupplier open, Runnable show) {
        super(label, width, 22);
        this.open = open;
        this.show = show;
        this.lit = new Smooth(open.getAsBoolean() ? 1 : 0, 30);
    }

    @Override
    protected void draw(Painter painter, float glow, long now) {
        float on = lit.toward(open.getAsBoolean() ? 1 : 0, now);
        int color = Colors.mix(Colors.mix(Theme.MUTED, Theme.TEXT, glow), Theme.CYAN, on);
        painter.text(Typeface.MEDIUM, 10, getMessage().getString(), 8, painter.middle(height / 2f, 10), color);
    }

    /** A bar instead of an outline, which would cover the highlight behind the text. */
    @Override
    protected void drawFocus(Painter painter) {
        painter.round(0, 5, 2, height - 10, 1, Theme.CYAN);
    }

    @Override
    public void onClick(MouseButtonEvent event, boolean doubleClick) {
        show.run();
    }

    @Override
    public boolean keyPressed(KeyEvent event) {
        if (!event.isSelection()) return false;
        clickSound();
        show.run();
        return true;
    }

    @Override
    protected MutableComponent createNarrationMessage() {
        return Component.translatable("gui.narrate.tab", getMessage());
    }
}
