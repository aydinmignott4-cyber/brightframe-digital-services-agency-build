package dev.anchorboost.gui.widget;

import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import dev.anchorboost.render.Typeface;
import dev.anchorboost.util.Smooth;
import java.util.List;
import java.util.function.Consumer;
import java.util.function.Supplier;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;

/** A few choices side by side, with one picked. */
public final class Segments<T> extends Control {
    public record Option<T>(T value, Component label) {}

    private static final float TEXT_SIZE = 9;
    private static final int INSET = 2;

    private final List<Option<T>> options;
    private final int[] starts;
    private final Supplier<T> value;
    private final Consumer<T> change;
    private final Smooth pillLeft;
    private final Smooth pillRight;

    public Segments(Component label, List<Option<T>> options, Supplier<T> value, Consumer<T> change) {
        super(label, 0, 18);
        this.options = options;
        this.value = value;
        this.change = change;
        starts = new int[options.size() + 1];
        starts[0] = INSET;
        for (int i = 0; i < options.size(); i++) {
            float text = Painter.measure(Typeface.MEDIUM, TEXT_SIZE, options.get(i).label().getString());
            starts[i + 1] = starts[i] + (int) Math.ceil(text) + 16;
        }
        setWidth(starts[options.size()] + INSET);
        pillLeft = new Smooth(starts[selected()], 30);
        pillRight = new Smooth(starts[selected() + 1], 30);
    }

    @Override
    protected void draw(Painter painter, float glow, long now) {
        int selected = selected();
        float left = pillLeft.toward(starts[selected], now);
        float right = pillRight.toward(starts[selected + 1], now);
        painter.round(0, 0, width, height, 4, lighten(Theme.RAISED, 0.05f * glow));
        painter.round(left, INSET, right - left, height - INSET * 2, 3, Theme.SEGMENT);
        for (int i = 0; i < options.size(); i++) {
            painter.centeredText(Typeface.MEDIUM, TEXT_SIZE, options.get(i).label().getString(),
                    (starts[i] + starts[i + 1]) / 2f, painter.middle(height / 2f, TEXT_SIZE),
                    i == selected ? Theme.TEXT : Theme.MUTED);
        }
    }

    @Override
    public void onClick(MouseButtonEvent event, boolean doubleClick) {
        int x = (int) event.x() - getX();
        int picked = 0;
        while (picked < options.size() - 1 && x >= starts[picked + 1]) picked++;
        change.accept(options.get(picked).value());
    }

    @Override
    public boolean keyPressed(KeyEvent event) {
        int next = selected();
        if (event.isSelection()) next = (next + 1) % options.size();
        else if (event.isLeft()) next = Math.max(0, next - 1);
        else if (event.isRight()) next = Math.min(options.size() - 1, next + 1);
        else return false;
        if (next != selected()) {
            clickSound();
            change.accept(options.get(next).value());
        }
        return true;
    }

    private int selected() {
        for (int i = 0; i < options.size(); i++) {
            if (options.get(i).value().equals(value.get())) return i;
        }
        return 0;
    }

    @Override
    protected MutableComponent createNarrationMessage() {
        return withValue(getMessage(), options.get(selected()).label()).copy();
    }
}
