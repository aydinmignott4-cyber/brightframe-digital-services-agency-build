package dev.anchorboost.hud;

import dev.anchorboost.AnchorBoostClient;
import dev.anchorboost.config.AnchorBoostConfig;
import dev.anchorboost.gui.HudEditorScreen;
import dev.anchorboost.hotbar.HotbarState;
import dev.anchorboost.hotbar.TrackedItem;
import dev.anchorboost.util.Smooth;
import net.fabricmc.fabric.api.client.rendering.v1.hud.HudElement;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.util.Util;

/** The HUD while playing. */
public final class AnchorHud implements HudElement {
    private final HudView view = new HudView();
    private final Smooth opacity = new Smooth(0, 35);

    /** Whether the player's settings call for the HUD right now. */
    public boolean isShowing() {
        Minecraft client = Minecraft.getInstance();
        AnchorBoostConfig.Hud style = AnchorBoostClient.config().hud;
        if (!style.enabled || client.options.hideGui || client.player == null || client.player.isSpectator()) return false;
        HotbarState hotbar = AnchorBoostClient.hotbar();
        return switch (style.visibility) {
            case ALWAYS -> true;
            case CARRYING -> hotbar.carrying();
            case HOLDING -> hotbar.holdingAny();
        };
    }

    public void flash(TrackedItem item) {
        view.flash(item, Util.getMillis());
    }

    @Override
    public void render(GuiGraphics graphics, DeltaTracker tickCounter) {
        Minecraft client = Minecraft.getInstance();
        if (client.screen instanceof HudEditorScreen) return;
        long now = Util.getMillis();
        float visible = opacity.toward(isShowing() ? 1 : 0, now);
        if (visible < 0.02f) return;
        AnchorBoostConfig.Hud style = AnchorBoostClient.config().hud;
        HudSpot spot = HudSpot.find(style, client.options, graphics.guiWidth(), graphics.guiHeight());
        view.draw(graphics, spot.left(), spot.top(), 1, style, AnchorBoostClient.hotbar(), visible, now);
    }
}
