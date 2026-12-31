package dev.anchorboost.gui.widget;

import dev.anchorboost.AnchorBoostClient;
import dev.anchorboost.hotbar.TrackedItem;
import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import dev.anchorboost.render.Typeface;
import java.util.function.IntConsumer;
import java.util.function.IntSupplier;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;

/** Picks a hotbar slot, or automatic. Slots that hold the item right now are underlined in its color. */
public final class SlotPicker extends Control {
    private static final int AUTO_WIDTH = 28;
    private static final int CHIP = 15;
    private static final int GAP = 2;

    private final TrackedItem item;
    private final IntSupplier value;
    private final IntConsumer change;

    /** The value is a slot from 1 to 9, or 0 for automatic. */
    public SlotPicker(Component label, TrackedItem item, IntSupplier value, IntConsumer change) {
        super(label, AUTO_WIDTH + 9 * (GAP + CHIP), CHIP);
        this.item = item;
        this.value = value;
        this.change = change;
    }

    @Override
    protected void draw(Painter painter, float glow, long now) {
        int selected = value.getAsInt();
        for (int slot = 0; slot <= 9; slot++) {
            float x = left(slot);
            float chipWidth = slot == 0 ? AUTO_WIDTH : CHIP;
            boolean on = slot == selected;
            painter.round(x, 0, chipWidth, CHIP, 3, on ? Theme.CYAN : lighten(Theme.RAISED, 0.05f * glow));
            if (slot > 0 && AnchorBoostClient.hotbar().of(item).inSlot(slot - 1)) {
                painter.round(x + 3, CHIP - 3, CHIP - 6, 1.5f, 0.75f, on ? Theme.ON_CYAN : item.color);
            }
            painter.centeredText(on ? Typeface.SEMIBOLD : Typeface.MEDIUM, 9, name(slot).getString(), x + chipWidth / 2,
                    painter.middle(CHIP / 2f, 9), on ? 0xFF000000 : Theme.MUTED);
        }
    }

    @Override
    public void onClick(MouseButtonEvent event, boolean doubleClick) {
        double x = event.x() - getX();
        change.accept(x < AUTO_WIDTH + GAP / 2f ? 0 : Math.min(9, 1 + (int) ((x - AUTO_WIDTH - GAP / 2f) / (CHIP + GAP))));
    }

    @Override
    public boolean keyPressed(KeyEvent event) {
        int next;
        if (event.getDigit() >= 0) next = event.getDigit();
        else if (event.isLeft()) next = Math.max(0, value.getAsInt() - 1);
        else if (event.isRight()) next = Math.min(9, value.getAsInt() + 1);
        else return false;
        if (next != value.getAsInt()) {
            clickSound();
            change.accept(next);
        }
        return true;
    }

    private static int left(int slot) {
        return slot == 0 ? 0 : AUTO_WIDTH + GAP + (slot - 1) * (CHIP + GAP);
    }

    private static Component name(int slot) {
        return slot == 0 ? Component.translatable("anchorboost.slot.auto") : Component.literal(Integer.toString(slot));
    }

    @Override
    protected MutableComponent createNarrationMessage() {
        return withValue(getMessage(), name(value.getAsInt())).copy();
    }
}
