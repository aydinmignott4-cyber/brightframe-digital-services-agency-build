package dev.anchorboost.gametest;

import dev.anchorboost.AnchorBoostClient;
import dev.anchorboost.config.AnchorBoostConfig;
import java.util.function.Function;
import net.fabricmc.fabric.api.client.gametest.v1.TestInput;
import net.fabricmc.fabric.api.client.gametest.v1.context.ClientGameTestContext;
import net.fabricmc.fabric.api.client.gametest.v1.context.TestSingleplayerContext;
import net.fabricmc.fabric.api.client.gametest.v1.screenshot.TestScreenshotOptions;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.block.state.BlockState;
import org.jspecify.annotations.Nullable;

/** Shortcuts for driving the game from a test. */
final class Game implements AutoCloseable {
    final ClientGameTestContext context;
    final @Nullable TestSingleplayerContext world;
    final TestInput input;

    private Game(ClientGameTestContext context, @Nullable TestSingleplayerContext world) {
        this.context = context;
        this.world = world;
        this.input = context.getInput();
    }

    /** The title screen, without a world. */
    static Game atTitle(ClientGameTestContext context) {
        // Without a graphics card, blur alone is slow enough to stall a world while it loads.
        blur(context, 0);
        return new Game(context, null);
    }

    /** Starts a new flat world with AnchorBoost at its default settings. */
    static Game start(ClientGameTestContext context) {
        blur(context, 0);
        TestSingleplayerContext world = context.worldBuilder().create();
        world.getClientWorld().waitForChunksDownload();
        Game game = new Game(context, world);
        game.defaultConfig();
        return game;
    }

    private static void blur(ClientGameTestContext context, int amount) {
        context.runOnClient(client -> client.options.menuBackgroundBlurriness().set(amount));
    }

    @Override
    public void close() {
        if (world != null) world.close();
    }

    static AnchorBoostConfig config() {
        return AnchorBoostClient.config();
    }

    void defaultConfig() {
        context.runOnClient(client -> {
            config().anchors = new AnchorBoostConfig.Anchors();
            config().hotbar = new AnchorBoostConfig.Hotbar();
            config().hud = new AnchorBoostConfig.Hud();
        });
    }

    void command(String command) {
        world.getServer().runCommand(command);
    }

    void waitTicks(int ticks) {
        context.waitTicks(ticks);
    }

    <T> T onClient(Function<Minecraft, T> action) {
        return context.computeOnClient(action::apply);
    }

    /** A clean obsidian floor with the player in the middle, looking straight ahead. */
    void arena() {
        command("effect give @a minecraft:resistance infinite 4 true");
        command("fill -8 -63 -8 8 -61 8 minecraft:obsidian");
        command("fill -8 -60 -8 8 -52 8 minecraft:air");
        command("kill @e[type=minecraft:item]");
        command("tp @a 0.5 -60 0.5 0 0");
        waitTicks(4);
    }

    /** Empties the inventory, then fills slots given as "hotbar.3 respawn_anchor 12". */
    void kit(String... slots) {
        command("clear @a");
        for (String slot : slots) {
            String[] parts = slot.split(" ");
            command("item replace entity @a " + parts[0] + " with minecraft:" + parts[1] + " " + parts[2]);
        }
        waitTicks(3);
    }

    void select(int slot) {
        context.runOnClient(client -> client.player.getInventory().setSelectedSlot(slot));
        waitTicks(2);
    }

    int selected() {
        return onClient(client -> client.player.getInventory().getSelectedSlot());
    }

    int selectedOnServer() {
        return world.getServer().computeOnServer(server ->
                server.getPlayerList().getPlayers().getFirst().getInventory().getSelectedSlot());
    }

    BlockState clientBlock(BlockPos pos) {
        return onClient(client -> client.level.getBlockState(pos));
    }

    BlockState serverBlock(BlockPos pos) {
        return world.getServer().computeOnServer(server ->
                server.getPlayerList().getPlayers().getFirst().level().getBlockState(pos));
    }

    void window(int width, int height, int guiScale) {
        input.resizeWindow(width, height);
        context.runOnClient(client -> {
            client.options.guiScale().set(guiScale);
            client.resizeDisplay();
        });
        waitTicks(2);
    }

    void moveMouse(double guiX, double guiY) {
        int scale = onClient(client -> client.getWindow().getGuiScale());
        input.setCursorPos(guiX * scale, guiY * scale);
        context.waitTick();
    }

    void clickAt(double guiX, double guiY) {
        moveMouse(guiX, guiY);
        input.pressMouse(0);
        context.waitTick();
    }

    void click(AbstractWidget widget) {
        clickAt(widget.getX() + widget.getWidth() / 2.0, widget.getY() + widget.getHeight() / 2.0);
    }

    void drag(double fromX, double fromY, double toX, double toY) {
        moveMouse(fromX, fromY);
        input.holdMouse(0);
        context.waitTick();
        moveMouse((fromX + toX) / 2, (fromY + toY) / 2);
        moveMouse(toX, toY);
        input.releaseMouse(0);
        context.waitTick();
    }

    /** Waits for animations to settle first, and shows menus with the game's usual blur behind them. */
    void screenshot(String name) {
        waitTicks(12);
        blur(context, 5);
        context.takeScreenshot(TestScreenshotOptions.of(name).disableCounterPrefix());
        blur(context, 0);
    }
}
