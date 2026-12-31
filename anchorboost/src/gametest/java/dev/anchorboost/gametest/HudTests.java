package dev.anchorboost.gametest;

import dev.anchorboost.AnchorBoostClient;
import dev.anchorboost.config.AnchorBoostConfig;
import dev.anchorboost.config.AnchorBoostConfig.Visibility;
import dev.anchorboost.hud.HudPlacement;
import dev.anchorboost.hud.HudSpot;
import dev.anchorboost.hud.HudView;
import dev.anchorboost.input.AnchorBoostKeys;
import com.mojang.blaze3d.platform.InputConstants;
import net.fabricmc.fabric.api.client.gametest.v1.FabricClientGameTest;
import net.fabricmc.fabric.api.client.gametest.v1.context.ClientGameTestContext;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.render.state.GuiRenderState;

/** When the HUD shows, where it sits at every GUI scale, and what drawing it costs. */
public final class HudTests implements FabricClientGameTest {
    private Game game;
    private Checks checks;

    @Override
    public void runTest(ClientGameTestContext context) {
        if (!Checks.wanted("HUD")) return;
        checks = new Checks("HUD");
        try (Game started = Game.start(context)) {
            game = started;
            game.window(1280, 720, 2);
            game.arena();
            game.kit("hotbar.0 diamond_sword 1", "hotbar.3 respawn_anchor 12", "hotbar.4 glowstone 64", "hotbar.8 totem_of_undying 1");
            visibility();
            states();
            scales();
            styles();
            cost();
        }
        checks.finish();
    }

    private boolean showing() {
        return game.onClient(client -> AnchorBoostClient.hud().isShowing());
    }

    private void visibility() {
        AnchorBoostConfig.Hud hud = Game.config().hud;
        game.select(0);
        checks.that("the HUD shows by default", showing());
        game.input.pressKey(AnchorBoostKeys.TOGGLE_HUD);
        checks.that("its key hides it", !showing() && !hud.enabled);
        game.screenshot("hud-hidden");
        game.input.pressKey(AnchorBoostKeys.TOGGLE_HUD);
        checks.that("and shows it again", showing() && hud.enabled);

        hud.visibility = Visibility.HOLDING;
        checks.that("Holding hides it while a sword is out", !showing());
        game.select(3);
        checks.that("and shows it with an anchor in hand", showing());
        game.select(0);
        hud.visibility = Visibility.CARRYING;
        checks.that("Carrying shows it with anchors in the hotbar", showing());
        game.kit("hotbar.0 diamond_sword 1");
        checks.that("and hides it with none left", !showing());
        hud.visibility = Visibility.ALWAYS;

        game.input.pressKey(InputConstants.KEY_F1);
        checks.that("F1 hides it with everything else", !showing());
        game.input.pressKey(InputConstants.KEY_F1);
        game.command("gamemode spectator @a");
        game.waitTicks(4);
        checks.that("spectators don't get it", !showing());
        game.command("gamemode survival @a");
        game.arena();
    }

    private void states() {
        game.kit("hotbar.0 diamond_sword 1", "hotbar.3 respawn_anchor 12", "hotbar.4 glowstone 64", "hotbar.8 totem_of_undying 1");
        game.select(3);
        game.screenshot("hud-holding");
        game.kit("hotbar.0 diamond_sword 1", "inventory.3 respawn_anchor 7");
        game.select(0);
        game.input.pressKey(AnchorBoostKeys.SELECT_ANCHOR);
        game.context.takeScreenshot("hud-flash");
        game.screenshot("hud-missing");
        game.input.pressKey(AnchorBoostKeys.TOGGLE_HUD);
        game.waitTicks(4);
        game.input.pressKey(AnchorBoostKeys.SELECT_GLOWSTONE);
        game.screenshot("hud-message");
        game.input.pressKey(AnchorBoostKeys.TOGGLE_HUD);
        game.kit("hotbar.0 diamond_sword 1", "hotbar.1 respawn_anchor 64", "hotbar.2 respawn_anchor 64", "hotbar.3 respawn_anchor 64",
                "hotbar.5 glowstone 64", "hotbar.6 glowstone 64", "weapon.offhand glowstone 64");
        game.select(0);
        game.screenshot("hud-full-kit");
    }

    private void scales() {
        game.kit("hotbar.0 diamond_sword 1", "hotbar.3 respawn_anchor 12", "hotbar.4 glowstone 64", "hotbar.8 totem_of_undying 1");
        game.select(3);
        int[][] windows = {{854, 480, 1}, {854, 480, 2}, {1920, 1080, 2}, {1920, 1080, 3}, {1920, 1080, 4}, {1280, 960, 4}};
        for (int[] window : windows) {
            game.window(window[0], window[1], window[2]);
            String name = window[0] + "x" + window[1] + "-gui" + window[2];
            checks.that("the HUD fits on screen at " + name, fits());
            game.screenshot("hud-" + name);
        }
        game.window(1920, 1080, 3);
        for (int scale : new int[] {50, 150, 200}) {
            Game.config().hud.scale = scale;
            checks.that("it fits at " + scale + "%", fits());
            game.screenshot("hud-size-" + scale);
        }
        Game.config().hud.scale = 100;
    }

    private boolean fits() {
        return game.onClient(client -> {
            int width = client.getWindow().getGuiScaledWidth();
            int height = client.getWindow().getGuiScaledHeight();
            AnchorBoostConfig.Hud hud = Game.config().hud;
            HudSpot spot = HudSpot.find(hud, client.options, width, height);
            boolean onScreen = spot.left() >= 0 && spot.top() >= 0
                    && spot.left() + HudView.width(hud) <= width && spot.top() + HudView.height(hud) <= height;
            boolean overHotbar = spot.left() < width / 2f + 91 && spot.top() + HudView.height(hud) > height - 22;
            return onScreen && !overHotbar;
        });
    }

    private void styles() {
        AnchorBoostConfig.Hud hud = Game.config().hud;
        hud.font = AnchorBoostConfig.TextFont.MINECRAFT;
        hud.accentColor = "#FF5FA2";
        hud.textShadow = true;
        hud.placement = new HudPlacement(HudPlacement.X.LEFT, HudPlacement.Y.TOP, 2, 2);
        game.screenshot("hud-minecraft-font");
        hud.font = AnchorBoostConfig.TextFont.CLEAN;
        hud.textColor = "#FFC24B";
        hud.backgroundOpacity = 0;
        hud.slotStrip = false;
        hud.placement = new HudPlacement(HudPlacement.X.CENTER, HudPlacement.Y.MIDDLE, 0, 60);
        game.screenshot("hud-bare");
        game.defaultConfig();
    }

    /** The HUD has to stay far below what a frame costs, even at hundreds of frames per second. */
    private void cost() {
        double micros = game.onClient(client -> {
            int rounds = 4000;
            for (int i = 0; i < rounds; i++) drawOnce(client);
            long start = System.nanoTime();
            for (int i = 0; i < rounds; i++) drawOnce(client);
            return (System.nanoTime() - start) / 1000.0 / rounds;
        });
        checks.that("drawing the HUD takes " + Math.round(micros * 10) / 10.0 + " microseconds a frame", micros < 150);
    }

    private static void drawOnce(net.minecraft.client.Minecraft client) {
        GuiGraphics graphics = new GuiGraphics(client, new GuiRenderState(), 0, 0);
        AnchorBoostClient.hud().render(graphics, client.getDeltaTracker());
    }
}
