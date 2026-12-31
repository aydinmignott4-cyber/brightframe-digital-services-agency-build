package com.anchorspeed;

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.Identifier;

/**
 * Runs on the server (dedicated, or the one built into single-player).
 *
 * <p>Registering a receiver makes Fabric API tell joining clients that this server knows the
 * "anchor-speed:allowed" channel. Clients speed up anchors only when they see it, so a server opts
 * in by installing the mod. The payload itself is empty and is never sent.
 */
public class AnchorSpeed implements ModInitializer {
	@Override
	public void onInitialize() {
		PayloadTypeRegistry.playC2S().register(Allowed.TYPE, Allowed.CODEC);
		ServerPlayNetworking.registerGlobalReceiver(Allowed.TYPE, (payload, context) -> { });
	}

	public record Allowed() implements CustomPacketPayload {
		public static final Type<Allowed> TYPE = new Type<>(Identifier.fromNamespaceAndPath("anchor-speed", "allowed"));
		public static final StreamCodec<RegistryFriendlyByteBuf, Allowed> CODEC = StreamCodec.unit(new Allowed());

		@Override
		public Type<Allowed> type() {
			return TYPE;
		}
	}
}
