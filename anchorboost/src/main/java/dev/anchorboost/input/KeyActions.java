package dev.anchorboost.input;

import dev.anchorboost.AnchorBoostClient;
import dev.anchorboost.config.AnchorBoostConfig;
import dev.anchorboost.gui.SettingsScreen;
import dev.anchorboost.hotbar.HotbarState;
import dev.anchorboost.hotbar.ItemStatus;
import dev.anchorboost.hotbar.SlotChooser;
import dev.anchorboost.hotbar.TrackedItem;
import java.util.Locale;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.network.chat.Component;

/** What each key does. One press is one action, the same as pressing a number key yourself. */
public final class KeyActions {
    private KeyActions() {}

    /**
     * Runs at the start of the tick, before the game handles clicks, so a slot change and a right click
     * made in the same twentieth of a second still land in the right order.
     */
    public static void tick(Minecraft client, HotbarState hotbar) {
        LocalPlayer player = client.player;
        if (pressed(AnchorBoostKeys.SELECT_ANCHOR)) select(player, hotbar, TrackedItem.ANCHOR);
        if (pressed(AnchorBoostKeys.SELECT_GLOWSTONE)) select(player, hotbar, TrackedItem.GLOWSTONE);
        if (pressed(AnchorBoostKeys.TOGGLE_HUD)) toggleHud(player);
        if (pressed(AnchorBoostKeys.OPEN_SETTINGS) && client.screen == null) client.setScreen(new SettingsScreen(null));
    }

    private static boolean pressed(KeyMapping key) {
        boolean pressed = false;
        while (key.consumeClick()) pressed = true;
        return pressed;
    }

    private static void select(LocalPlayer player, HotbarState hotbar, TrackedItem item) {
        if (player.isSpectator()) return;
        ItemStatus status = hotbar.of(item);
        if (status.target() != SlotChooser.NONE) {
            // The game itself tells the server about the new slot, right before the next click.
            player.getInventory().setSelectedSlot(status.target());
            return;
        }
        if (AnchorBoostClient.hud().isShowing()) {
            AnchorBoostClient.hud().flash(item);
        } else {
            String place = status.place().name().toLowerCase(Locale.ROOT);
            player.displayClientMessage(Component.translatable("anchorboost.missing." + item.key + "." + place), true);
        }
    }

    private static void toggleHud(LocalPlayer player) {
        AnchorBoostConfig.Hud hud = AnchorBoostClient.config().hud;
        hud.enabled = !hud.enabled;
        AnchorBoostClient.configChanged();
        player.displayClientMessage(Component.translatable(hud.enabled ? "anchorboost.hud.shown" : "anchorboost.hud.hidden"), true);
    }
}
