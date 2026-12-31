package dev.anchorboost.gui.widget;

import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import java.util.List;
import java.util.function.Consumer;
import java.util.function.Supplier;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;

/** A row of ready-made colors. */
public final class Swatches extends Control {
    public record Swatch(String hex, int color, Component name) {}

    private static final int STEP = 17;

    private final List<Swatch> swatches;
    private final Supplier<String> value;
    private final Consumer<String> change;

    public Swatches(Component label, List<Swatch> swatches, Supplier<String> value, Consumer<String> change) {
        super(label, swatches.size() * STEP, STEP);
        this.swatches = swatches;
        this.value = value;
        this.change = change;
    }

    @Override
    protected void draw(Painter painter, float glow, long now) {
        int selected = selected();
        for (int i = 0; i < swatches.size(); i++) {
            float x = i * STEP + STEP / 2f;
            if (i == selected) {
                painter.disc(x, STEP / 2f, 8.5f, 0xFFFFFFFF);
                painter.disc(x, STEP / 2f, 7.5f, Theme.BASE);
            }
            painter.disc(x, STEP / 2f, 6, swatches.get(i).color());
        }
    }

    @Override
    protected float cornerRadius() {
        return 8;
    }

    @Override
    public void onClick(MouseButtonEvent event, boolean doubleClick) {
        change.accept(swatches.get(Math.clamp((int) (event.x() - getX()) / STEP, 0, swatches.size() - 1)).hex());
    }

    @Override
    public boolean keyPressed(KeyEvent event) {
        if (!event.isLeft() && !event.isRight()) return false;
        int next = Math.clamp(selected() + (event.isRight() ? 1 : -1), 0, swatches.size() - 1);
        if (next != selected()) {
            clickSound();
            change.accept(swatches.get(next).hex());
        }
        return true;
    }

    /** -1 while a custom color is in use. */
    private int selected() {
        for (int i = 0; i < swatches.size(); i++) {
            if (swatches.get(i).hex().equalsIgnoreCase(value.get())) return i;
        }
        return -1;
    }

    @Override
    protected MutableComponent createNarrationMessage() {
        int selected = selected();
        return withValue(getMessage(), selected < 0 ? Component.literal(value.get()) : swatches.get(selected).name()).copy();
    }
}
