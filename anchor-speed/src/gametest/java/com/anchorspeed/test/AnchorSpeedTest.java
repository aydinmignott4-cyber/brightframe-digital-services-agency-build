package com.anchorspeed.test;

import com.anchorspeed.AnchorSpeed;
import java.util.ArrayList;
import java.util.List;
import net.fabricmc.fabric.api.client.gametest.v1.FabricClientGameTest;
import net.fabricmc.fabric.api.client.gametest.v1.context.ClientGameTestContext;
import net.fabricmc.fabric.api.client.gametest.v1.context.TestDedicatedServerContext;
import net.fabricmc.fabric.api.client.gametest.v1.context.TestServerContext;
import net.fabricmc.fabric.api.client.gametest.v1.context.TestSingleplayerContext;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.core.BlockPos;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.RespawnAnchorBlock;
import net.minecraft.world.level.block.state.BlockState;

/** Plays the real client with a held use button and measures the ticks between block changes. */
public class AnchorSpeedTest implements FabricClientGameTest {
	private static final BlockPos TARGET = new BlockPos(0, -60, 1);
	// Three gaps between the four charges, then the gap before the full anchor explodes. The last one
	// must be the same with and without the speed-up. It shows as 5, not 4, because the client
	// predicts charges but has to hear about the explosion from the server.
	private static final List<Integer> VANILLA = List.of(4, 4, 4, 5);
	private static final List<Integer> FAST = List.of(2, 2, 2, 5);

	@Override
	public void runTest(ClientGameTestContext context) {
		try (TestSingleplayerContext world = context.worldBuilder().create()) {
			world.getClientWorld().waitForChunksRender();
			check(context, world.getServer(), "single-player", FAST);
		}

		try (TestDedicatedServerContext server = context.worldBuilder().createServer(); var connection = server.connect()) {
			connection.getClientWorld().waitForChunksRender();
			check(context, server, "server with the mod", FAST);
		}

		// Without the receiver, a server looks to the client like one that does not have the mod.
		ServerPlayNetworking.unregisterGlobalReceiver(AnchorSpeed.Allowed.TYPE.id());
		try (TestDedicatedServerContext server = context.worldBuilder().createServer(); var connection = server.connect()) {
			connection.getClientWorld().waitForChunksRender();
			check(context, server, "server without the mod", VANILLA);
		}
	}

	private static void check(ClientGameTestContext context, TestServerContext server, String where, List<Integer> expectedAnchor) {
		server.runCommand("gamemode survival @a");
		server.runCommand("tp @a 0.5 -60 0.5 0 45");

		for (String hand : List.of("mainhand", "offhand")) {
			prepare(context, server, "respawn_anchor", hand);
			expect(where + ", anchor, " + hand, expectedAnchor, holdUse(context, 4));
			server.runCommand("effect give @a instant_health 1 10");
			server.runCommand("fill -5 -61 -5 5 -61 5 grass_block");
			server.runCommand("fill -5 -60 -5 5 -57 5 air");
			server.runCommand("tp @a 0.5 -60 0.5 0 45");
		}

		prepare(context, server, "respawn_anchor", "mainhand");
		context.getInput().holdKeyFor(options -> options.keyUse, 2);
		context.waitTicks(10);
		expect(where + ", charges and glowstone used by a 2-tick tap", List.of(1, 1), List.of(
				context.computeOnClient(mc -> mc.level.getBlockState(TARGET).getValue(RespawnAnchorBlock.CHARGE)),
				server.computeOnServer(s -> 64 - s.getPlayerList().getPlayers().getFirst().getInventory().countItem(Items.GLOWSTONE))));

		prepare(context, server, "note_block", "mainhand");
		expect(where + ", note block (control)", List.of(4, 4, 4, 4), holdUse(context, 4));
	}

	private static void prepare(ClientGameTestContext context, TestServerContext server, String block, String hand) {
		server.runCommand("effect give @a resistance infinite 4 true");
		server.runCommand("clear @a");
		server.runCommand("setblock 0 -60 1 " + block);
		server.runCommand("item replace entity @a weapon." + hand + " with glowstone 64");
		context.waitTicks(20);
	}

	/** Holds use until the target has changed {@code gaps + 1} times; returns the ticks between changes. */
	private static List<Integer> holdUse(ClientGameTestContext context, int gaps) {
		List<Integer> result = new ArrayList<>();
		BlockState last = context.computeOnClient(mc -> mc.level.getBlockState(TARGET));
		int lastTick = -1;
		context.getInput().holdKey(options -> options.keyUse);

		for (int tick = 0; tick < 60 && result.size() < gaps; tick++) {
			context.waitTick();
			BlockState now = context.computeOnClient(mc -> mc.level.getBlockState(TARGET));

			if (now != last) {
				if (lastTick >= 0) {
					result.add(tick - lastTick);
				}

				last = now;
				lastTick = tick;
			}
		}

		context.getInput().releaseKey(options -> options.keyUse);
		context.waitTicks(10);
		return result;
	}

	private static void expect(String what, List<Integer> expected, List<Integer> actual) {
		System.out.println("[AnchorSpeedTest] " + what + ": " + actual);

		if (!expected.equals(actual)) {
			throw new AssertionError(what + ": expected " + expected + " but got " + actual);
		}
	}
}
