package dev.anchorboost;

import dev.anchorboost.config.AnchorBoostConfig;
import dev.anchorboost.config.ConfigStore;
import dev.anchorboost.hotbar.HotbarState;
import dev.anchorboost.hotbar.HotbarTracker;
import dev.anchorboost.hud.AnchorHud;
import dev.anchorboost.hud.SlotMarks;
import dev.anchorboost.input.AnchorBoostKeys;
import dev.anchorboost.input.KeyActions;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientLifecycleEvents;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayConnectionEvents;
import net.fabricmc.fabric.api.client.rendering.v1.hud.HudElementRegistry;
import net.fabricmc.fabric.api.client.rendering.v1.hud.VanillaHudElements;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.resources.Identifier;
import net.minecraft.util.Util;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Starts the mod and holds the parts that live as long as the game does. */
public final class AnchorBoostClient implements ClientModInitializer {
    public static final String MOD_ID = "anchorboost";
    public static final Logger LOGGER = LoggerFactory.getLogger("AnchorBoost");

    private static final ConfigStore STORE =
            new ConfigStore(FabricLoader.getInstance().getConfigDir().resolve(MOD_ID + ".json"), Util.ioPool());
    private static final HotbarTracker TRACKER = new HotbarTracker();
    private static final AnchorHud HUD = new AnchorHud();

    @Override
    public void onInitializeClient() {
        STORE.load();
        AnchorBoostKeys.register();
        HudElementRegistry.attachElementAfter(VanillaHudElements.HOTBAR, id("slot_marks"), new SlotMarks());
        HudElementRegistry.attachElementBefore(VanillaHudElements.CHAT, id("hud"), HUD);
        ClientTickEvents.START_CLIENT_TICK.register(AnchorBoostClient::tick);
        ClientPlayConnectionEvents.DISCONNECT.register((listener, client) -> saveNow());
        ClientLifecycleEvents.CLIENT_STOPPING.register(client -> saveNow());
    }

    private static void tick(Minecraft client) {
        if (client.player == null) {
            TRACKER.clear();
        } else {
            if (TRACKER.update(client.player.getInventory(), config().hotbar)) configChanged();
            KeyActions.tick(client, TRACKER.state());
        }
        STORE.tick(Util.getMillis());
    }

    public static AnchorBoostConfig config() {
        return STORE.config();
    }

    /** Call after changing a setting. It saves on its own a moment later. */
    public static void configChanged() {
        STORE.changed(Util.getMillis());
    }

    /** Saves right away if anything changed. */
    public static void saveNow() {
        STORE.flush();
    }

    public static boolean couldNotSave() {
        return STORE.state() == ConfigStore.SaveState.FAILED;
    }

    /** Counts are from this tick. The selected slot is live, so the HUD never trails the game's hotbar. */
    public static HotbarState hotbar() {
        LocalPlayer player = Minecraft.getInstance().player;
        HotbarState state = TRACKER.state();
        return player == null ? state : state.withSelected(player.getInventory().getSelectedSlot());
    }

    public static AnchorHud hud() {
        return HUD;
    }

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }
}
