package dev.anchorboost.gui.widget;

import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import dev.anchorboost.util.Colors;
import dev.anchorboost.util.Smooth;
import it.unimi.dsi.fastutil.booleans.BooleanConsumer;
import java.util.function.BooleanSupplier;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.CommonComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;

public final class Switch extends Control {
    private final BooleanSupplier value;
    private final BooleanConsumer change;
    private final Smooth position;

    public Switch(Component label, BooleanSupplier value, BooleanConsumer change) {
        super(label, 26, 14);
        this.value = value;
        this.change = change;
        this.position = new Smooth(value.getAsBoolean() ? 1 : 0, 30);
    }

    @Override
    protected void draw(Painter painter, float glow, long now) {
        float on = position.toward(value.getAsBoolean() ? 1 : 0, now);
        painter.round(0, 0, 26, 14, 7, lighten(Colors.mix(Theme.TRACK, Theme.CYAN, on), 0.12f * glow));
        painter.disc(7 + 12 * on, 7, 5, Colors.mix(0xFF8C99B2, Theme.ON_CYAN, on));
    }

    @Override
    protected float cornerRadius() {
        return 7;
    }

    @Override
    public void onClick(MouseButtonEvent event, boolean doubleClick) {
        change.accept(!value.getAsBoolean());
    }

    @Override
    public boolean keyPressed(KeyEvent event) {
        if (!event.isSelection()) return false;
        clickSound();
        change.accept(!value.getAsBoolean());
        return true;
    }

    @Override
    protected MutableComponent createNarrationMessage() {
        return withValue(getMessage(), value.getAsBoolean() ? CommonComponents.OPTION_ON : CommonComponents.OPTION_OFF).copy();
    }
}
