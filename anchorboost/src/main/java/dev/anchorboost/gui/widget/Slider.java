package dev.anchorboost.gui.widget;

import com.mojang.blaze3d.platform.cursor.CursorType;
import com.mojang.blaze3d.platform.cursor.CursorTypes;
import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import dev.anchorboost.render.Typeface;
import java.util.function.IntConsumer;
import java.util.function.IntSupplier;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.client.sounds.SoundManager;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;

/** Picks a percentage. */
public final class Slider extends Control {
    private static final int VALUE_WIDTH = 32;
    private static final float KNOB = 5;

    private final int min;
    private final int max;
    private final int step;
    private final IntSupplier value;
    private final IntConsumer change;

    public Slider(Component label, int trackWidth, int min, int max, int step, IntSupplier value, IntConsumer change) {
        super(label, trackWidth + VALUE_WIDTH, 14);
        this.min = min;
        this.max = max;
        this.step = step;
        this.value = value;
        this.change = change;
    }

    @Override
    protected void draw(Painter painter, float glow, long now) {
        float track = trackWidth();
        float knobX = KNOB + (track - KNOB * 2) * (value.getAsInt() - min) / (max - min);
        painter.round(0, 5, track, 4, 2, Theme.TRACK);
        painter.round(0, 5, knobX, 4, 2, Theme.CYAN);
        painter.disc(knobX, 7, KNOB + 0.75f * glow, 0xFFFFFFFF);
        String text = value.getAsInt() + "%";
        painter.text(Typeface.MEDIUM, 9, text, width - painter.width(Typeface.MEDIUM, 9, text), painter.middle(7, 9), Theme.TEXT);
    }

    @Override
    public void onClick(MouseButtonEvent event, boolean doubleClick) {
        followMouse(event);
    }

    @Override
    protected void onDrag(MouseButtonEvent event, double dx, double dy) {
        followMouse(event);
    }

    @Override
    public void onRelease(MouseButtonEvent event) {
        clickSound();
    }

    /** A slider clicks when it's let go, like the game's own. */
    @Override
    public void playDownSound(SoundManager sounds) {}

    @Override
    public boolean keyPressed(KeyEvent event) {
        if (!event.isLeft() && !event.isRight()) return false;
        set(value.getAsInt() + (event.isRight() ? step : -step));
        return true;
    }

    private void followMouse(MouseButtonEvent event) {
        double along = (event.x() - getX() - KNOB) / (trackWidth() - KNOB * 2);
        set(min + (int) Math.round(along * (max - min) / step) * step);
    }

    private void set(int wanted) {
        int next = Math.clamp(wanted, min, max);
        if (next != value.getAsInt()) change.accept(next);
    }

    private int trackWidth() {
        return width - VALUE_WIDTH;
    }

    @Override
    protected CursorType cursor() {
        return CursorTypes.RESIZE_EW;
    }

    @Override
    protected MutableComponent createNarrationMessage() {
        return Component.translatable("gui.narrate.slider",
                withValue(getMessage(), Component.literal(value.getAsInt() + "%")));
    }
}
