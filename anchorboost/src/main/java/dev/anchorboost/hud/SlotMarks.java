package dev.anchorboost.hud;

import dev.anchorboost.AnchorBoostClient;
import dev.anchorboost.hotbar.HotbarState;
import dev.anchorboost.hotbar.TrackedItem;
import dev.anchorboost.render.Painter;
import net.fabricmc.fabric.api.client.rendering.v1.hud.HudElement;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.world.level.GameType;

/** A colored edge under the hotbar slots that hold anchors or glowstone. */
public final class SlotMarks implements HudElement {
    @Override
    public void render(GuiGraphics graphics, DeltaTracker tickCounter) {
        Minecraft client = Minecraft.getInstance();
        if (!AnchorBoostClient.config().hotbar.markSlots || client.options.hideGui) return;
        if (client.gameMode == null || client.gameMode.getPlayerMode() == GameType.SPECTATOR) return;
        HotbarState hotbar = AnchorBoostClient.hotbar();
        if (!hotbar.carrying()) return;
        // The hotbar is 182 by 22 pixels, with a slot every 20.
        try (Painter painter = new Painter(graphics, graphics.guiWidth() / 2 - 88, graphics.guiHeight() - 3, 1)) {
            for (TrackedItem item : TrackedItem.values()) {
                for (int slot = 0; slot < 9; slot++) {
                    if (hotbar.of(item).inSlot(slot)) painter.round(slot * 20 + 1, 0, 14, 2, 1, item.color);
                }
            }
        }
    }
}
