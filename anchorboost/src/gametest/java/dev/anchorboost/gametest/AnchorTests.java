package dev.anchorboost.gametest;

import com.mojang.blaze3d.platform.InputConstants;
import dev.anchorboost.AnchorBoostClient;
import dev.anchorboost.gametest.mixin.ConnectionAccess;
import dev.anchorboost.gametest.mixin.HandAccess;
import dev.anchorboost.hotbar.HotbarState;
import dev.anchorboost.hotbar.ItemStatus;
import dev.anchorboost.hotbar.SlotChooser;
import dev.anchorboost.input.AnchorBoostKeys;
import io.netty.channel.Channel;
import io.netty.channel.ChannelHandlerContext;
import io.netty.channel.ChannelOutboundHandlerAdapter;
import io.netty.channel.ChannelPromise;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import net.fabricmc.fabric.api.client.gametest.v1.FabricClientGameTest;
import net.fabricmc.fabric.api.client.gametest.v1.context.ClientGameTestContext;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.resources.language.I18n;
import net.minecraft.core.BlockPos;
import net.minecraft.network.protocol.game.ServerboundInteractPacket;
import net.minecraft.network.protocol.game.ServerboundPlayerActionPacket;
import net.minecraft.network.protocol.game.ServerboundSetCarriedItemPacket;
import net.minecraft.network.protocol.game.ServerboundSwingPacket;
import net.minecraft.network.protocol.game.ServerboundUseItemOnPacket;
import net.minecraft.network.protocol.game.ServerboundUseItemPacket;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.RespawnAnchorBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.EntityHitResult;

/** Finding items, the select keys, and what happens when an anchor goes off. */
public final class AnchorTests implements FabricClientGameTest {
    /** Straight ahead at eye level. */
    private static final BlockPos TARGET = new BlockPos(0, -59, 2);
    private static final int RIGHT_CLICK = 1;

    private static final List<Class<?>> ACTION_PACKETS = List.of(ServerboundUseItemOnPacket.class,
            ServerboundUseItemPacket.class, ServerboundSwingPacket.class, ServerboundSetCarriedItemPacket.class,
            ServerboundPlayerActionPacket.class, ServerboundInteractPacket.class);

    private volatile boolean serverRefuses;

    @Override
    public void runTest(ClientGameTestContext context) {
        if (!Checks.wanted("Anchors")) return;
        UseBlockCallback.EVENT.register((player, level, hand, hit) ->
                serverRefuses && !level.isClientSide() ? InteractionResult.FAIL : InteractionResult.PASS);
        Checks checks = new Checks("Anchors");
        try (Game game = Game.start(context)) {
            game.window(854, 480, 2);
            game.arena();
            startup(game, checks);
            findingItems(game, checks);
            selectKeys(game, checks);
            debugKeys(game, checks);
            instantClear(game, checks);
            withLag(game, checks);
            fullCycle(game, checks);
            samePackets(game, checks);
            steadyHand(game, checks);
            nether(game, checks);
        }
        checks.finish();
    }

    private void startup(Game game, Checks checks) {
        checks.that("the mod is loaded", FabricLoader.getInstance().isModLoaded(AnchorBoostClient.MOD_ID));
        List<KeyMapping> registered = game.onClient(client -> Arrays.asList(client.options.keyMappings));
        checks.that("all four keys are registered with the game", registered.containsAll(AnchorBoostKeys.ALL));
        for (KeyMapping key : AnchorBoostKeys.ALL) {
            checks.that(key.getName() + " has a readable name", I18n.exists(key.getName()));
        }
        checks.that("the key category has a readable name", I18n.exists("key.category.anchorboost.keys"));
        List<String> clashes = game.onClient(client -> AnchorBoostKeys.ALL.stream()
                .flatMap(key -> AnchorBoostKeys.sharedWith(key).stream()).toList());
        checks.equal("no default key clashes with a vanilla one", List.of(), clashes);
    }

    private void findingItems(Game game, Checks checks) {
        game.kit("hotbar.0 stick 1", "hotbar.3 respawn_anchor 12", "inventory.5 respawn_anchor 30", "weapon.offhand glowstone 10");
        game.select(0);
        HotbarState state = game.onClient(client -> AnchorBoostClient.hotbar());
        checks.equal("counts anchors across the hotbar and inventory", 42, state.anchors().count());
        checks.equal("knows which hotbar slot holds them", 1 << 3, state.anchors().hotbarSlots());
        checks.equal("counts glowstone in the off hand", 10, state.glowstone().count());
        checks.equal("says it's in the off hand", ItemStatus.Place.OFF_HAND, state.glowstone().place());

        game.kit("inventory.0 respawn_anchor 1");
        state = game.onClient(client -> AnchorBoostClient.hotbar());
        checks.equal("notices anchors that aren't on the hotbar", ItemStatus.Place.INVENTORY, state.anchors().place());
        checks.equal("and has no slot to go to", SlotChooser.NONE, state.anchors().target());
        checks.equal("notices having no glowstone", ItemStatus.Place.NOWHERE, state.glowstone().place());
    }

    private void selectKeys(Game game, Checks checks) {
        game.kit("hotbar.0 stick 1", "hotbar.3 respawn_anchor 12", "hotbar.4 glowstone 64");
        game.select(0);
        game.input.pressKey(AnchorBoostKeys.SELECT_ANCHOR);
        checks.equal("the anchor key goes to the anchors", 3, game.selected());
        game.waitTicks(2);
        checks.equal("and the server knows", 3, game.selectedOnServer());
        game.input.pressKey(AnchorBoostKeys.SELECT_GLOWSTONE);
        checks.equal("the glowstone key goes to the glowstone", 4, game.selected());

        game.kit("hotbar.0 stick 1", "hotbar.2 respawn_anchor 5", "hotbar.6 respawn_anchor 5");
        game.select(6);
        game.select(0);
        game.input.pressKey(AnchorBoostKeys.SELECT_ANCHOR);
        checks.equal("returns to the slot anchors were last held in", 6, game.selected());
        Game.config().hotbar.anchorSlot = 3;
        game.select(0);
        game.input.pressKey(AnchorBoostKeys.SELECT_ANCHOR);
        checks.equal("a slot locked in settings wins", 2, game.selected());
        Game.config().hotbar.anchorSlot = 9;
        game.select(0);
        game.input.pressKey(AnchorBoostKeys.SELECT_ANCHOR);
        checks.equal("a locked slot without anchors falls back to one that has them", 6, game.selected());
        Game.config().hotbar.anchorSlot = 0;

        game.kit("hotbar.0 stick 1", "inventory.3 respawn_anchor 5");
        game.select(0);
        game.input.pressKey(AnchorBoostKeys.SELECT_ANCHOR);
        checks.equal("stays put when anchors aren't on the hotbar", 0, game.selected());

        // Press the key and right click within one tick.
        game.arena();
        game.command("tp @a 0.5 -60 0.5 0 60");
        game.kit("hotbar.0 stick 1", "hotbar.3 respawn_anchor 12");
        game.select(0);
        game.input.holdKey(AnchorBoostKeys.SELECT_ANCHOR);
        game.input.holdMouse(RIGHT_CLICK);
        game.context.waitTick();
        int anchorsLeft = game.onClient(client -> client.player.getInventory().getItem(3).getCount());
        game.input.releaseMouse(RIGHT_CLICK);
        game.input.releaseKey(AnchorBoostKeys.SELECT_ANCHOR);
        checks.equal("switching and clicking in the same tick places an anchor", 11, anchorsLeft);
        game.waitTicks(3);
        checks.equal("exactly one anchor stands there", 1, anchorsNearby(game));
    }

    /** F3+B shows hitboxes and F3+H shows item details. Neither should also press the mod's key. */
    private void debugKeys(Game game, Checks checks) {
        game.kit("hotbar.0 stick 1", "hotbar.3 respawn_anchor 12", "hotbar.4 glowstone 64");
        game.select(0);
        for (int key : new int[] {InputConstants.KEY_B, InputConstants.KEY_V, InputConstants.KEY_H}) {
            // Twice, so whatever it toggles is back to normal.
            for (int i = 0; i < 2; i++) {
                game.input.holdKey(InputConstants.KEY_F3);
                game.context.waitTick();
                game.input.pressKey(key);
                game.input.releaseKey(InputConstants.KEY_F3);
                game.context.waitTick();
            }
        }
        checks.equal("F3 combinations don't change the slot", 0, game.selected());
        checks.that("or hide the HUD", Game.config().hud.enabled);
    }

    private void instantClear(Game game, Checks checks) {
        game.arena();
        game.kit("hotbar.0 stick 1", "hotbar.4 glowstone 64");
        game.select(0);

        charged(game, 1);
        checks.that("a detonated anchor is gone on screen before the server replies", useAnchor(game).isAir());
        game.waitTicks(5);
        checks.that("it really blew up on the server", game.serverBlock(TARGET).isAir());
        checks.that("and stays gone on screen", game.clientBlock(TARGET).isAir());

        Game.config().anchors.instantClear = false;
        game.arena();
        charged(game, 1);
        checks.that("with the setting off, it waits for the server", useAnchor(game).is(Blocks.RESPAWN_ANCHOR));
        game.waitTicks(5);
        checks.that("and then goes away", game.clientBlock(TARGET).isAir());
        Game.config().anchors.instantClear = true;

        game.arena();
        charged(game, 2);
        serverRefuses = true;
        checks.that("if the server is going to refuse, it still disappears first", useAnchor(game).isAir());
        game.waitTicks(6);
        serverRefuses = false;
        BlockState restored = game.clientBlock(TARGET);
        checks.that("then the anchor comes back", restored.is(Blocks.RESPAWN_ANCHOR));
        checks.equal("with its charges", 2, restored.is(Blocks.RESPAWN_ANCHOR) ? restored.getValue(RespawnAnchorBlock.CHARGE) : -1);

        charged(game, 0);
        useAnchor(game);
        checks.that("an uncharged anchor is left alone", game.clientBlock(TARGET).is(Blocks.RESPAWN_ANCHOR));

        game.select(4);
        BlockState charging = useAnchor(game);
        checks.that("charging with glowstone doesn't clear it", charging.is(Blocks.RESPAWN_ANCHOR));
        checks.equal("it gains a charge", 1, charging.is(Blocks.RESPAWN_ANCHOR) ? charging.getValue(RespawnAnchorBlock.CHARGE) : -1);
        charged(game, 4);
        checks.that("a full anchor goes off even with glowstone in hand", useAnchor(game).isAir());
    }

    /** The server's answers take a quarter of a second here. That's when Instant clear matters. */
    private void withLag(Game game, Checks checks) {
        game.arena();
        game.kit("hotbar.0 stick 1", "hotbar.3 respawn_anchor 12");
        game.select(3);
        game.command("summon minecraft:zombie 0.5 -60 3.5 {NoAI:1b,Invulnerable:1b,Silent:1b}");
        checks.that("with lag, an opponent behind a detonated anchor can be hit right away", seesPastDetonatedAnchor(game, true));
        checks.that("without the mod, the old anchor is still in the way", !seesPastDetonatedAnchor(game, false));
        Game.config().anchors.instantClear = true;
        game.command("kill @e[type=minecraft:zombie]");

        game.arena();
        BlockPos spot = new BlockPos(0, -60, 1);
        game.command("setblock 0 -60 1 minecraft:respawn_anchor[charges=1]");
        game.command("tp @a 0.5 -60 0.5 0 50");
        game.waitTicks(4);
        int gaps = 0;
        try (SlowConnection slow = new SlowConnection(game, 5)) {
            game.input.pressMouse(RIGHT_CLICK);
            checks.that("with lag, the anchor is gone after one click", game.clientBlock(spot).isAir());
            game.input.pressMouse(RIGHT_CLICK);
            for (int tick = 0; tick < 14; tick++) {
                if (!game.clientBlock(spot).is(Blocks.RESPAWN_ANCHOR)) gaps++;
                game.context.waitTick();
            }
        }
        checks.equal("the next anchor stands in the same spot one tick later and never flickers", 0, gaps);
        checks.that("and the server has it too", game.serverBlock(spot).is(Blocks.RESPAWN_ANCHOR));
    }

    private boolean seesPastDetonatedAnchor(Game game, boolean modOn) {
        Game.config().anchors.instantClear = modOn;
        charged(game, 1);
        try (SlowConnection slow = new SlowConnection(game, 5)) {
            game.input.pressMouse(RIGHT_CLICK);
            game.context.waitTick();
            return game.onClient(client -> client.hitResult instanceof EntityHitResult);
        }
    }

    /** Places, charges, and detonates two anchors in a row using only keys and clicks. */
    private void fullCycle(Game game, Checks checks) {
        game.arena();
        game.command("tp @a 0.5 -60 0.5 0 50");
        game.kit("hotbar.0 stick 1", "hotbar.3 respawn_anchor 12", "hotbar.4 glowstone 64");
        game.select(0);
        for (int round = 1; round <= 2; round++) {
            game.input.pressKey(AnchorBoostKeys.SELECT_ANCHOR);
            game.input.pressMouse(RIGHT_CLICK);
            checks.equal("round " + round + ": the anchor is placed", 1, anchorsNearby(game));
            game.input.pressKey(AnchorBoostKeys.SELECT_GLOWSTONE);
            game.input.pressMouse(RIGHT_CLICK);
            game.input.pressKey(AnchorBoostKeys.SELECT_ANCHOR);
            game.input.pressMouse(RIGHT_CLICK);
            game.waitTicks(4);
            checks.equal("round " + round + ": it went off", 0, anchorsNearby(game));
            game.command("tp @a 0.5 -60 0.5 0 50");
            game.waitTicks(4);
        }
        HotbarState state = game.onClient(client -> AnchorBoostClient.hotbar());
        checks.equal("two anchors used", 10, state.anchors().count());
        checks.equal("two glowstone used", 62, state.glowstone().count());
    }

    private void samePackets(Game game, Checks checks) {
        List<String> without = detonationPackets(game, false);
        List<String> with = detonationPackets(game, true);
        checks.that("something was sent: " + with, !with.isEmpty());
        checks.equal("the mod sends exactly what the game sends on its own", without, with);
    }

    private List<String> detonationPackets(Game game, boolean modOn) {
        game.arena();
        game.kit("hotbar.0 stick 1", "hotbar.3 respawn_anchor 12");
        game.select(3);
        Game.config().anchors.instantClear = modOn;
        Game.config().anchors.steadyHand = modOn;
        charged(game, 1);
        List<String> sent = new CopyOnWriteArrayList<>();
        Channel channel = game.onClient(client ->
                ((ConnectionAccess) client.getConnection().getConnection()).anchorboost$channel());
        channel.pipeline().addLast("anchorboost_recorder", new ChannelOutboundHandlerAdapter() {
            @Override
            public void write(ChannelHandlerContext context, Object packet, ChannelPromise promise) throws Exception {
                if (ACTION_PACKETS.stream().anyMatch(type -> type.isInstance(packet))) sent.add(packet.getClass().getSimpleName());
                super.write(context, packet, promise);
            }
        });
        game.input.pressMouse(RIGHT_CLICK);
        game.waitTicks(8);
        channel.pipeline().remove("anchorboost_recorder");
        Game.config().anchors.instantClear = true;
        Game.config().anchors.steadyHand = true;
        return List.copyOf(sent);
    }

    private void steadyHand(Game game, Checks checks) {
        game.arena();
        game.kit("hotbar.0 diamond_sword 1", "hotbar.3 respawn_anchor 12", "hotbar.4 glowstone 64");
        Hand steady = handAfterSwitch(game, true, 3);
        Hand normal = handAfterSwitch(game, false, 3);
        checks.equal("the hand is up one tick after switching to anchors", 1f, steady.height);
        checks.that("and already shows the anchor", steady.showsHeldItem);
        checks.that("without it, the hand has to rise first (" + normal.height + ")", normal.height < 1);
        checks.equal("attack cooldown is the same either way", normal.cooldown, steady.cooldown);
        checks.equal("glowstone works too", 1f, handAfterSwitch(game, true, 4).height);

        game.select(3);
        game.waitTicks(20);
        Hand swordOn = handAfterSwitchFrom(game, true, 3, 0);
        Hand swordOff = handAfterSwitchFrom(game, false, 3, 0);
        checks.equal("switching to a sword animates as usual", swordOff.height, swordOn.height);
        Game.config().anchors.steadyHand = true;
    }

    private record Hand(float height, boolean showsHeldItem, float cooldown) {}

    private Hand handAfterSwitch(Game game, boolean steady, int slot) {
        return handAfterSwitchFrom(game, steady, 0, slot);
    }

    private Hand handAfterSwitchFrom(Game game, boolean steady, int from, int to) {
        Game.config().anchors.steadyHand = steady;
        game.select(from);
        game.waitTicks(25);
        game.context.runOnClient(client -> client.player.getInventory().setSelectedSlot(to));
        game.context.waitTick();
        return game.onClient(client -> {
            HandAccess hand = (HandAccess) client.gameRenderer.itemInHandRenderer;
            return new Hand(hand.anchorboost$mainHandHeight(),
                    hand.anchorboost$mainHandItem() == client.player.getMainHandItem(),
                    client.player.getAttackStrengthScale(0));
        });
    }

    private void nether(Game game, Checks checks) {
        game.kit("hotbar.0 stick 1");
        game.command("gamemode creative @a");
        game.command("execute in minecraft:the_nether run tp @a 0.5 100 0.5 0 0");
        game.context.waitFor(client -> client.level != null && client.screen == null
                && client.level.dimension() == Level.NETHER, 1200);
        game.world.getClientWorld().waitForChunksDownload();
        for (String command : List.of("fill -3 99 -3 3 99 3 minecraft:obsidian", "fill -3 100 -3 3 104 3 minecraft:air",
                "setblock 0 101 2 minecraft:respawn_anchor[charges=1]", "tp @a 0.5 100 0.5 0 0")) {
            game.command("execute in minecraft:the_nether run " + command);
        }
        game.select(0);
        game.waitTicks(10);
        BlockPos anchor = new BlockPos(0, 101, 2);
        checks.that("in the Nether an anchor stays, because it sets a spawn point", useAnchor(game, anchor).is(Blocks.RESPAWN_ANCHOR));
        game.waitTicks(5);
        checks.that("and the server agrees", game.serverBlock(anchor).is(Blocks.RESPAWN_ANCHOR));
    }

    private void charged(Game game, int charges) {
        game.command("setblock 0 -59 2 minecraft:air");
        game.command("setblock 0 -59 2 minecraft:respawn_anchor[charges=" + charges + "]");
        game.command("tp @a 0.5 -60 0.5 0 0");
        game.waitTicks(4);
    }

    private BlockState useAnchor(Game game) {
        return useAnchor(game, TARGET);
    }

    /**
     * Right clicks what the player is looking at and returns what the screen shows before the server could
     * possibly have answered: both happen in one go on the client thread.
     */
    private BlockState useAnchor(Game game, BlockPos expected) {
        return game.onClient(client -> {
            if (!(client.hitResult instanceof BlockHitResult hit) || !hit.getBlockPos().equals(expected)) {
                throw new AssertionError("Not looking at the anchor but at " + client.hitResult);
            }
            client.gameMode.useItemOn(client.player, InteractionHand.MAIN_HAND, hit);
            return client.level.getBlockState(expected);
        });
    }

    private int anchorsNearby(Game game) {
        return game.onClient(client -> {
            int found = 0;
            for (BlockPos pos : BlockPos.betweenClosed(-8, -63, -8, 8, -55, 8)) {
                if (client.level.getBlockState(pos).is(Blocks.RESPAWN_ANCHOR)) found++;
            }
            return found;
        });
    }
}
