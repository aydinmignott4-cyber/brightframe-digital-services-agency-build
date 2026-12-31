package dev.anchorboost.gui.widget;

import com.mojang.blaze3d.platform.cursor.CursorType;
import com.mojang.blaze3d.platform.cursor.CursorTypes;
import dev.anchorboost.render.Painter;
import dev.anchorboost.util.Colors;
import java.util.function.Consumer;
import java.util.function.Supplier;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.client.sounds.SoundManager;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;

/** Picks any hue, for colors the swatches don't have. */
public final class HueSlider extends Control {
    private static final int STOPS = 48;
    private static final float KNOB = 6;

    private final Supplier<String> value;
    private final Consumer<String> change;

    public HueSlider(Component label, int width, Supplier<String> value, Consumer<String> change) {
        super(label, width, 14);
        this.value = value;
        this.change = change;
    }

    @Override
    protected void draw(Painter painter, float glow, long now) {
        float span = width - KNOB * 2;
        for (int i = 0; i < STOPS; i++) {
            float x = KNOB + span * i / STOPS;
            painter.rect(x, 5, span / STOPS, 4, Colors.fromHue((float) i / STOPS));
        }
        painter.round(KNOB - 2, 5, 3, 4, 2, true, false, Colors.fromHue(0));
        painter.round(width - KNOB - 1, 5, 3, 4, 2, false, true, Colors.fromHue(0));
        float hue = Colors.hueOf(Colors.parse(value.get()));
        if (hue < 0) return;
        float knobX = KNOB + span * hue;
        painter.disc(knobX, 7, KNOB + 0.75f * glow, 0xFFFFFFFF);
        painter.disc(knobX, 7, KNOB - 1.5f, Colors.parse(value.get()));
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

    @Override
    public void playDownSound(SoundManager sounds) {}

    @Override
    public boolean keyPressed(KeyEvent event) {
        if (!event.isLeft() && !event.isRight()) return false;
        float hue = Math.max(0, Colors.hueOf(Colors.parse(value.get())));
        set(hue + (event.isRight() ? 0.02f : -0.02f));
        return true;
    }

    private void followMouse(MouseButtonEvent event) {
        set((float) ((event.x() - getX() - KNOB) / (width - KNOB * 2)));
    }

    private void set(float hue) {
        // Stop just short of a full turn, which would jump back to the start.
        String hex = Colors.toHex(Colors.fromHue(Math.clamp(hue, 0f, 0.995f)));
        if (!hex.equals(value.get())) change.accept(hex);
    }

    @Override
    protected CursorType cursor() {
        return CursorTypes.RESIZE_EW;
    }

    @Override
    protected MutableComponent createNarrationMessage() {
        return Component.translatable("gui.narrate.slider", withValue(getMessage(), Component.literal(value.get())));
    }
}
