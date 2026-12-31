package dev.anchorboost.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import dev.anchorboost.config.AnchorBoostConfig.TextFont;
import dev.anchorboost.config.AnchorBoostConfig.Visibility;
import dev.anchorboost.config.ConfigStore.SaveState;
import dev.anchorboost.hud.HudPlacement;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.Deque;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class ConfigStoreTest {
    @TempDir
    Path dir;

    private Path file() {
        return dir.resolve("config").resolve("anchorboost.json");
    }

    private ConfigStore store() {
        ConfigStore store = new ConfigStore(file(), Runnable::run);
        store.load();
        return store;
    }

    @Test
    void startsWithDefaultsWhenThereIsNoFile() {
        AnchorBoostConfig config = store().config();
        assertTrue(config.anchors.instantClear);
        assertTrue(config.hud.enabled);
        assertEquals(HudPlacement.DEFAULT, config.hud.placement);
        assertFalse(Files.exists(file()));
    }

    @Test
    void everySettingSurvivesARestart() {
        ConfigStore first = store();
        AnchorBoostConfig config = first.config();
        config.anchors.instantClear = false;
        config.anchors.steadyHand = false;
        config.hotbar.anchorSlot = 6;
        config.hotbar.glowstoneSlot = 7;
        config.hotbar.lastAnchorSlot = 3;
        config.hotbar.lastGlowstoneSlot = 4;
        config.hotbar.markSlots = false;
        config.hud.enabled = false;
        config.hud.visibility = Visibility.HOLDING;
        config.hud.scale = 145;
        config.hud.placement = new HudPlacement(HudPlacement.X.LEFT, HudPlacement.Y.MIDDLE, 12.5f, -20);
        config.hud.font = TextFont.MINECRAFT;
        config.hud.textShadow = true;
        config.hud.textColor = "#FFD166";
        config.hud.accentColor = "#FF4D6D";
        config.hud.backgroundOpacity = 30;
        config.hud.slotStrip = false;
        first.changed(0);
        first.flush();

        AnchorBoostConfig loaded = store().config();
        assertFalse(loaded.anchors.instantClear);
        assertFalse(loaded.anchors.steadyHand);
        assertEquals(6, loaded.hotbar.anchorSlot);
        assertEquals(7, loaded.hotbar.glowstoneSlot);
        assertEquals(3, loaded.hotbar.lastAnchorSlot);
        assertEquals(4, loaded.hotbar.lastGlowstoneSlot);
        assertFalse(loaded.hotbar.markSlots);
        assertFalse(loaded.hud.enabled);
        assertEquals(Visibility.HOLDING, loaded.hud.visibility);
        assertEquals(145, loaded.hud.scale);
        assertEquals(config.hud.placement, loaded.hud.placement);
        assertEquals(TextFont.MINECRAFT, loaded.hud.font);
        assertTrue(loaded.hud.textShadow);
        assertEquals("#FFD166", loaded.hud.textColor);
        assertEquals("#FF4D6D", loaded.hud.accentColor);
        assertEquals(30, loaded.hud.backgroundOpacity);
        assertFalse(loaded.hud.slotStrip);
    }

    @Test
    void savesByItselfOnceChangesStop() {
        ConfigStore store = store();
        store.config().hud.scale = 120;
        store.changed(1000);
        store.tick(1100);
        assertEquals(SaveState.PENDING, store.state());
        store.config().hud.scale = 130;
        store.changed(1300);
        store.tick(1500);
        assertFalse(Files.exists(file()));
        store.tick(1300 + ConfigStore.SAVE_DELAY_MS);
        assertEquals(SaveState.SAVED, store.state());
        assertEquals(130, store().config().hud.scale);
    }

    @Test
    void aSlowOldWriteNeverReplacesANewerOne() {
        Deque<Runnable> waiting = new ArrayDeque<>();
        ConfigStore store = new ConfigStore(file(), waiting::add);
        store.load();
        store.config().hud.scale = 110;
        store.changed(0);
        store.tick(5000);
        store.config().hud.scale = 180;
        store.changed(6000);
        store.flush();
        waiting.forEach(Runnable::run);
        assertEquals(180, store().config().hud.scale);
    }

    @Test
    void unreadableFileIsKeptAndDefaultsAreUsed() throws IOException {
        Files.createDirectories(file().getParent());
        Files.writeString(file(), "{ not json");
        assertEquals(100, store().config().hud.scale);
        assertEquals("{ not json", Files.readString(dir.resolve("config").resolve("anchorboost.json.broken")));
    }

    @Test
    void handEditedValuesAreRepaired() throws IOException {
        Files.createDirectories(file().getParent());
        Files.writeString(file(), """
                {"anchors": null,
                 "hotbar": {"anchorSlot": 14, "glowstoneSlot": -2},
                 "hud": {"scale": 9000, "backgroundOpacity": -5, "visibility": "SOMETIMES",
                         "font": null, "accentColor": "cyan", "textColor": "ffd166", "placement": {"x": "NOWHERE"}}}
                """);
        AnchorBoostConfig config = store().config();
        assertNotNull(config.anchors);
        assertEquals(0, config.hotbar.anchorSlot);
        assertEquals(0, config.hotbar.glowstoneSlot);
        assertEquals(AnchorBoostConfig.MAX_SCALE, config.hud.scale);
        assertEquals(0, config.hud.backgroundOpacity);
        assertEquals(Visibility.ALWAYS, config.hud.visibility);
        assertEquals(TextFont.CLEAN, config.hud.font);
        assertEquals(AnchorBoostConfig.DEFAULT_ACCENT, config.hud.accentColor);
        assertEquals("#FFD166", config.hud.textColor);
        assertEquals(HudPlacement.DEFAULT, config.hud.placement);
    }

    @Test
    void reportsAFailedSave() throws IOException {
        // A file where the config folder should be makes the folder impossible to create.
        Files.writeString(dir.resolve("config"), "in the way");
        ConfigStore store = new ConfigStore(file(), Runnable::run);
        store.changed(0);
        store.flush();
        assertEquals(SaveState.FAILED, store.state());
    }
}
