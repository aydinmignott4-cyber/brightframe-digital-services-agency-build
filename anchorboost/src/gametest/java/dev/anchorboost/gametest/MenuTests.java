package dev.anchorboost.gametest;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.mojang.blaze3d.platform.InputConstants;
import dev.anchorboost.AnchorBoostClient;
import dev.anchorboost.config.AnchorBoostConfig;
import dev.anchorboost.config.AnchorBoostConfig.TextFont;
import dev.anchorboost.config.AnchorBoostConfig.Visibility;
import dev.anchorboost.config.ConfigStore;
import dev.anchorboost.gui.HudEditorScreen;
import dev.anchorboost.gui.SettingsScreen;
import dev.anchorboost.gui.widget.HueSlider;
import dev.anchorboost.gui.widget.KeyButton;
import dev.anchorboost.gui.widget.PushButton;
import dev.anchorboost.gui.widget.Segments;
import dev.anchorboost.gui.widget.Slider;
import dev.anchorboost.gui.widget.SlotPicker;
import dev.anchorboost.gui.widget.Swatches;
import dev.anchorboost.gui.widget.Switch;
import dev.anchorboost.gui.widget.TabButton;
import dev.anchorboost.hud.HudPlacement;
import dev.anchorboost.hud.HudSpot;
import dev.anchorboost.hud.HudView;
import dev.anchorboost.input.AnchorBoostKeys;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import net.fabricmc.fabric.api.client.gametest.v1.FabricClientGameTest;
import net.fabricmc.fabric.api.client.gametest.v1.context.ClientGameTestContext;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.TitleScreen;

/** Uses the settings menu and the HUD editor with a real cursor and real keys, and checks what gets saved. */
public final class MenuTests implements FabricClientGameTest {
    private static final Path FILE = FabricLoader.getInstance().getConfigDir().resolve("anchorboost.json");
    private static final Gson GSON = new GsonBuilder().create();

    private Game game;
    private Checks checks;

    @Override
    public void runTest(ClientGameTestContext context) {
        if (!Checks.wanted("Menu")) return;
        checks = new Checks("Menu");
        game = Game.atTitle(context);
        withoutWorld();
        if (FabricLoader.getInstance().isModLoaded("modmenu")) fromModMenu();
        try (Game started = Game.start(context)) {
            game = started;
            game.window(1280, 720, 2);
            game.arena();
            game.kit("hotbar.0 diamond_sword 1", "hotbar.3 respawn_anchor 12", "hotbar.4 glowstone 64");
            game.waitTicks(4);
            openAndClose();
            anchorsPage();
            hotbarPage();
            hudPage();
            editor();
            keysPage();
            keyboardOnly();
            smallWindow();
            reload();
        }
        checks.finish();
    }

    /** Mod Menu can open the settings from the title screen, where there's no world or player. */
    private void withoutWorld() {
        game.window(1280, 720, 2);
        game.context.setScreen(() -> new SettingsScreen(new TitleScreen()));
        game.screenshot("menu-title-screen");
        for (String page : List.of("Hotbar", "Keybinds", "HUD")) tab(page);
        game.click(find(PushButton.class, "Move"));
        checks.that("the editor opens without a world", on(HudEditorScreen.class));
        game.screenshot("editor-title-screen");
        game.click(find(PushButton.class, "Done"));
        game.input.pressKey(InputConstants.KEY_ESCAPE);
        checks.that("Esc goes back to the screen it came from", on(TitleScreen.class));
    }

    private void fromModMenu() {
        game.context.clickScreenButton("modmenu.title");
        game.waitTicks(5);
        game.input.typeChars("AnchorBoost");
        game.waitTicks(5);
        // The search leaves one mod, at the top of the list on the left.
        game.clickAt(80, 60);
        game.screenshot("mod-menu");
        // Its settings button is the small one at the right, next to the mod's name.
        game.clickAt(game.onClient(client -> client.screen.width) - 14, 57);
        checks.that("Mod Menu's settings button opens the menu", on(SettingsScreen.class));
        game.input.pressKey(InputConstants.KEY_ESCAPE);
        checks.that("and closing it returns to Mod Menu",
                game.onClient(client -> client.screen.getClass().getName().contains("modmenu")));
        game.context.setScreen(TitleScreen::new);
    }

    private void openAndClose() {
        game.input.pressKey(AnchorBoostKeys.OPEN_SETTINGS);
        checks.that("the settings key opens the menu", on(SettingsScreen.class));
        checks.that("the game keeps running behind it", !game.onClient(client -> client.isPaused()));
        game.input.pressKey(AnchorBoostKeys.OPEN_SETTINGS);
        checks.that("the same key closes it", game.onClient(client -> client.screen) == null);
        game.input.pressKey(AnchorBoostKeys.OPEN_SETTINGS);
        game.input.pressKey(InputConstants.KEY_ESCAPE);
        checks.that("so does Esc", game.onClient(client -> client.screen) == null);
        game.input.pressKey(AnchorBoostKeys.OPEN_SETTINGS);
    }

    private void anchorsPage() {
        tab("Anchors");
        game.screenshot("menu-anchors");
        game.click(find(Switch.class, "Instant clear"));
        checks.that("the instant clear switch turns it off", !Game.config().anchors.instantClear);
        game.waitTicks(14);
        checks.that("and it saves on its own", !saved().anchors.instantClear);
        game.screenshot("menu-anchors-off");
        game.click(find(Switch.class, "Instant clear"));
        checks.that("a second click turns it back on", Game.config().anchors.instantClear);
        game.click(find(Switch.class, "Steady hand"));
        checks.that("steady hand switches off", !Game.config().anchors.steadyHand);
        game.click(find(Switch.class, "Steady hand"));
    }

    private void hotbarPage() {
        tab("Hotbar");
        SlotPicker anchors = find(SlotPicker.class, "Anchor slot");
        // The chips are 28 pixels for Auto, then 15 each with 2 between them.
        game.clickAt(anchors.getX() + 28 + 4 * 17 + 9, anchors.getY() + 7);
        checks.equal("clicking chip 5 locks anchors to slot 5", 5, Game.config().hotbar.anchorSlot);
        SlotPicker glowstone = find(SlotPicker.class, "Glowstone slot");
        game.clickAt(glowstone.getX() + 28 + 8 * 17 + 9, glowstone.getY() + 7);
        checks.equal("chip 9 works too", 9, Game.config().hotbar.glowstoneSlot);
        game.screenshot("menu-hotbar");
        game.clickAt(anchors.getX() + 10, anchors.getY() + 7);
        checks.equal("Auto clears it", 0, Game.config().hotbar.anchorSlot);
        game.clickAt(glowstone.getX() + 10, glowstone.getY() + 7);
        game.click(find(Switch.class, "Mark slots on the hotbar"));
        checks.that("slot marks switch off", !Game.config().hotbar.markSlots);
        game.click(find(Switch.class, "Mark slots on the hotbar"));
    }

    private void hudPage() {
        tab("HUD");
        AnchorBoostConfig.Hud hud = Game.config().hud;
        game.screenshot("menu-hud");
        game.click(find(Switch.class, "Show HUD"));
        checks.that("the HUD switches off", !hud.enabled);
        game.click(find(Switch.class, "Show HUD"));

        Segments<?> when = find(Segments.class, "When");
        game.clickAt(when.getRight() - 12, when.getY() + 9);
        checks.equal("the last segment is Holding", Visibility.HOLDING, hud.visibility);
        game.clickAt(when.getX() + 10, when.getY() + 9);
        checks.equal("the first is Always", Visibility.ALWAYS, hud.visibility);

        Slider size = find(Slider.class, "Size");
        double y = size.getY() + 7;
        game.drag(size.getX() + 40, y, size.getX() + 300, y);
        checks.equal("dragging the size slider past the end stops at 200", 200, hud.scale);
        game.screenshot("menu-hud-200");
        game.drag(size.getX() + 100, y, size.getX() - 50, y);
        checks.equal("and at 50 on the other side", 50, hud.scale);
        hud.scale = 100;

        reveal(find(Swatches.class, "Accent color"));
        Swatches accent = find(Swatches.class, "Accent color");
        game.clickAt(accent.getX() + 3 * 17 + 8, accent.getY() + 8);
        checks.equal("a swatch sets the accent", "#FF5FA2", hud.accentColor);
        HueSlider hue = find(HueSlider.class, "Any accent color");
        game.clickAt(hue.getX() + hue.getWidth() / 2.0, hue.getY() + 7);
        String custom = hud.accentColor;
        checks.that("the hue slider sets another color (" + custom + ")", !custom.equals("#FF5FA2"));

        reveal(find(Slider.class, "Background"));
        Slider background = find(Slider.class, "Background");
        game.clickAt(background.getX() + 5, background.getY() + 7);
        checks.equal("background slides to 0", 0, hud.backgroundOpacity);

        reveal(find(Segments.class, "Font"));
        Segments<?> font = find(Segments.class, "Font");
        game.clickAt(font.getRight() - 12, font.getY() + 9);
        checks.equal("the font switches to Minecraft's", TextFont.MINECRAFT, hud.font);
        reveal(find(Swatches.class, "Text color"));
        Swatches text = find(Swatches.class, "Text color");
        game.clickAt(text.getX() + 3 * 17 + 8, text.getY() + 8);
        checks.equal("a swatch sets the text color", "#FFC24B", hud.textColor);
        reveal(find(Switch.class, "Slot strip"));
        game.click(find(Switch.class, "Text shadow"));
        checks.that("text shadow switches on", hud.textShadow);
        game.screenshot("menu-hud-scrolled");
        game.click(find(Switch.class, "Slot strip"));
        checks.that("the slot strip switches off", !hud.slotStrip);
        game.waitTicks(14);
        checks.equal("all of it reached the file", GSON.toJson(Game.config()), GSON.toJson(saved()));
        game.defaultConfig();
    }

    private void editor() {
        // The page still holds the old settings objects, so open it again.
        game.input.pressKey(InputConstants.KEY_ESCAPE);
        game.input.pressKey(AnchorBoostKeys.OPEN_SETTINGS);
        AnchorBoostConfig.Hud hud = Game.config().hud;
        reveal(find(PushButton.class, "Move"));
        game.click(find(PushButton.class, "Move"));
        checks.that("Move opens the editor", on(HudEditorScreen.class));
        game.screenshot("editor");

        HudSpot spot = spot();
        dragHud(spot, 6, 5);
        checks.equal("dropping it near the top left corner snaps to it",
                new HudPlacement(HudPlacement.X.LEFT, HudPlacement.Y.TOP, 2, 2), hud.placement);

        spot = spot();
        float centered = (640 - HudView.width(hud)) / 2;
        game.moveMouse(spot.left() + 20, spot.top() + 10);
        game.input.holdMouse(0);
        game.context.waitTick();
        game.moveMouse(centered + 23, 100);
        game.screenshot("editor-dragging");
        game.input.releaseMouse(0);
        game.context.waitTick();
        checks.equal("it snaps to the middle of the screen", HudPlacement.X.CENTER, hud.placement.x());
        checks.equal("exactly", 0f, hud.placement.dx());

        float before = spot().left();
        game.input.pressKey(InputConstants.KEY_RIGHT);
        checks.equal("an arrow key moves it by one pixel", before + 1, spot().left());
        game.moveMouse(320, 300);
        game.input.scroll(1);
        game.waitTicks(1);
        checks.equal("scrolling up makes it bigger", 105, hud.scale);
        game.click(find(PushButton.class, "Reset"));
        checks.equal("Reset puts it back", HudPlacement.DEFAULT, hud.placement);
        checks.equal("at its normal size", 100, hud.scale);
        game.click(find(PushButton.class, "Done"));
        checks.that("Done returns to the menu", on(SettingsScreen.class));
    }

    private void keysPage() {
        tab("Keybinds");
        KeyButton anchor = find(KeyButton.class, "Select anchor");
        game.click(anchor);
        game.screenshot("menu-keys-listening");
        game.input.pressKey(InputConstants.KEY_G);
        checks.equal("pressing a key binds it", "key.keyboard.g", AnchorBoostKeys.SELECT_ANCHOR.saveString());
        checks.that("it's written to the game's own options",
                options().contains("key_key.anchorboost.select_anchor:key.keyboard.g"));
        game.screenshot("menu-keys-clash");

        game.click(find(KeyButton.class, "Select glowstone"));
        game.input.pressMouse(4);
        checks.equal("side mouse buttons work as keys", "key.mouse.5", AnchorBoostKeys.SELECT_GLOWSTONE.saveString());
        game.click(find(KeyButton.class, "Show or hide the HUD"));
        game.input.pressKey(InputConstants.KEY_ESCAPE);
        checks.that("Esc clears a key and leaves the menu open",
                AnchorBoostKeys.TOGGLE_HUD.isUnbound() && on(SettingsScreen.class));

        // Try the new keys in the game.
        game.input.pressKey(InputConstants.KEY_ESCAPE);
        game.select(0);
        game.input.pressKey(InputConstants.KEY_G);
        checks.equal("the new anchor key works in game", 3, game.selected());
        game.input.pressMouse(4);
        checks.equal("so does the mouse button", 4, game.selected());

        game.input.pressKey(AnchorBoostKeys.OPEN_SETTINGS);
        reveal(find(PushButton.class, "Reset keys"));
        game.click(find(PushButton.class, "Reset keys"));
        checks.that("Reset keys restores all four", AnchorBoostKeys.ALL.stream().allMatch(KeyMapping::isDefault));
        game.screenshot("menu-keys");
        game.input.pressKey(InputConstants.KEY_ESCAPE);
    }

    private void keyboardOnly() {
        game.input.pressKey(AnchorBoostKeys.OPEN_SETTINGS);
        tab("Anchors");
        for (int i = 0; i < 12 && !(focused() instanceof Switch); i++) game.input.pressKey(InputConstants.KEY_TAB);
        checks.that("Tab reaches the first switch", focused() instanceof Switch);
        game.screenshot("menu-focus");
        boolean before = Game.config().anchors.instantClear;
        game.input.pressKey(InputConstants.KEY_SPACE);
        checks.equal("Space flips it", !before, Game.config().anchors.instantClear);
        game.input.pressKey(InputConstants.KEY_SPACE);

        tab("HUD");
        for (int i = 0; i < 24 && !(focused() instanceof HueSlider); i++) game.input.pressKey(InputConstants.KEY_TAB);
        game.waitTicks(10);
        int bottom = game.onClient(client -> client.screen.height);
        checks.that("tabbing further down scrolls the page along",
                focused() instanceof HueSlider slider && slider.getBottom() < bottom - 20);
        game.input.pressKey(InputConstants.KEY_ESCAPE);
    }

    /** 320 by 240 is the smallest Minecraft's interface ever gets. */
    private void smallWindow() {
        game.window(960, 720, 3);
        game.input.pressKey(AnchorBoostKeys.OPEN_SETTINGS);
        for (String page : List.of("Anchors", "Hotbar", "HUD", "Keybinds")) {
            tab(page);
            List<AbstractWidget> widgets = game.onClient(client -> client.screen.children().stream()
                    .filter(AbstractWidget.class::isInstance).map(AbstractWidget.class::cast).toList());
            checks.that(page + " fits a tiny window sideways",
                    widgets.stream().allMatch(widget -> widget.getX() >= 12 && widget.getRight() <= 320 - 12));
            checks.that("and nothing on it overlaps", widgets.stream().noneMatch(one -> widgets.stream().anyMatch(
                    other -> one != other && one.getRectangle().overlaps(other.getRectangle()) && sameArea(one, other))));
            game.screenshot("menu-small-" + page.toLowerCase(Locale.ROOT));
        }
        tab("HUD");
        reveal(find(Switch.class, "Slot strip"));
        game.screenshot("menu-small-hud-scrolled");
        tab("HUD");
        reveal(find(PushButton.class, "Move"));
        game.click(find(PushButton.class, "Move"));
        checks.that("the editor still opens there", on(HudEditorScreen.class));
        game.screenshot("editor-small");
        game.input.pressKey(InputConstants.KEY_ESCAPE);
        game.window(1920, 1080, 4);
        game.screenshot("menu-1080p");
        game.input.pressKey(InputConstants.KEY_ESCAPE);
        game.window(1280, 720, 2);
    }

    /** Tabs don't scroll, so rows may pass above or below them, but never beside. */
    private static boolean sameArea(AbstractWidget one, AbstractWidget other) {
        return one instanceof TabButton == other instanceof TabButton;
    }

    /** Closing the menu writes right away, and a fresh start reads the same settings back. */
    private void reload() {
        game.input.pressKey(AnchorBoostKeys.OPEN_SETTINGS);
        tab("Hotbar");
        SlotPicker anchors = find(SlotPicker.class, "Anchor slot");
        game.clickAt(anchors.getX() + 28 + 1 * 17 + 9, anchors.getY() + 7);
        game.input.pressKey(InputConstants.KEY_ESCAPE);
        checks.equal("closing the menu saves at once", 2, saved().hotbar.anchorSlot);
        ConfigStore fresh = new ConfigStore(FILE, Runnable::run);
        fresh.load();
        checks.equal("a restart would load the same settings", GSON.toJson(Game.config()), GSON.toJson(fresh.config()));
        checks.that("saving never failed", !AnchorBoostClient.couldNotSave());
    }

    // Helpers

    private void tab(String name) {
        game.click(find(TabButton.class, name));
        game.waitTicks(4);
    }

    private boolean on(Class<? extends Screen> type) {
        return game.onClient(client -> type.isInstance(client.screen));
    }

    private Object focused() {
        return game.onClient(client -> client.screen.getFocused());
    }

    private <T extends AbstractWidget> T find(Class<T> type, String label) {
        return game.onClient(client -> {
            List<T> found = client.screen.children().stream().filter(type::isInstance).map(type::cast)
                    .filter(widget -> widget.getMessage().getString().equals(label)).toList();
            if (found.size() != 1) throw new AssertionError("Expected one " + type.getSimpleName() + " \"" + label + "\", found " + found.size());
            return found.getFirst();
        });
    }

    /** Scrolls the page until all of this control can be seen. */
    private void reveal(AbstractWidget widget) {
        int panelBottom = game.onClient(client -> (client.screen.height + Math.min(262, client.screen.height - 20)) / 2);
        game.moveMouse(game.onClient(client -> client.screen.width) / 2.0, panelBottom - 20);
        for (int i = 0; i < 30 && widget.getBottom() > panelBottom - 6; i++) {
            game.input.scroll(-1);
            game.waitTicks(8);
        }
    }

    private HudSpot spot() {
        return game.onClient(client -> HudSpot.find(Game.config().hud, client.options, client.screen.width, client.screen.height));
    }

    private void dragHud(HudSpot from, float left, float top) {
        game.drag(from.left() + 20, from.top() + 10, left + 20, top + 10);
    }

    private static AnchorBoostConfig saved() {
        return GSON.fromJson(read(FILE), AnchorBoostConfig.class);
    }

    private static String options() {
        return read(FabricLoader.getInstance().getGameDir().resolve("options.txt"));
    }

    private static String read(Path file) {
        try {
            return Files.readString(file);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
