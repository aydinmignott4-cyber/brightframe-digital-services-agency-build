package dev.anchorboost.gui.widget;

import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import dev.anchorboost.render.Typeface;
import java.util.function.BooleanSupplier;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;

/** Shows a key bind. Pressing it asks the screen to listen for a new key. */
public final class KeyButton extends Control {
    private static final float TEXT_SIZE = 10;

    private final KeyMapping mapping;
    private final BooleanSupplier listening;
    private final Runnable listen;

    public KeyButton(KeyMapping mapping, BooleanSupplier listening, Runnable listen) {
        super(Component.translatable(mapping.getName()), 84, 18);
        this.mapping = mapping;
        this.listening = listening;
        this.listen = listen;
    }

    public KeyMapping mapping() {
        return mapping;
    }

    @Override
    protected void draw(Painter painter, float glow, long now) {
        boolean waiting = listening.getAsBoolean();
        painter.round(0, 0, width, height, 4, waiting ? Theme.CYAN_WASH : lighten(Theme.RAISED, 0.08f * glow));
        String text = Painter.fit(Typeface.MEDIUM, TEXT_SIZE, current().getString(), width - 8);
        painter.centeredText(Typeface.MEDIUM, TEXT_SIZE, text, width / 2f, painter.middle(height / 2f, TEXT_SIZE),
                waiting ? Theme.CYAN : mapping.isUnbound() ? Theme.FAINT : Theme.TEXT);
    }

    private Component current() {
        return listening.getAsBoolean()
                ? Component.translatable("anchorboost.keys.press_a_key") : mapping.getTranslatedKeyMessage();
    }

    @Override
    public void onClick(MouseButtonEvent event, boolean doubleClick) {
        listen.run();
    }

    @Override
    public boolean keyPressed(KeyEvent event) {
        if (!event.isSelection()) return false;
        clickSound();
        listen.run();
        return true;
    }

    @Override
    protected MutableComponent createNarrationMessage() {
        return wrapDefaultNarrationMessage(withValue(getMessage(), current()));
    }
}
