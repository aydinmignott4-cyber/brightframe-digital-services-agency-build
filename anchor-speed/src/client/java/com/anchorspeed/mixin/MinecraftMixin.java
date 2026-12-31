package com.anchorspeed.mixin;

import com.anchorspeed.AnchorSpeed;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.MultiPlayerGameMode;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.level.block.RespawnAnchorBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;

@Mixin(Minecraft.class)
public abstract class MinecraftMixin {
	/** Ticks between charges while use is held. Vanilla waits 4. */
	@Unique
	private static final int CHARGE_DELAY = 2;

	/** Ticks until a held use button acts again. Vanilla sets it to 4 just before the call wrapped below. */
	@Shadow
	private int rightClickDelay;

	@WrapOperation(
			method = "startUseItem",
			at = @At(
					value = "INVOKE",
					target = "Lnet/minecraft/client/multiplayer/MultiPlayerGameMode;useItemOn(Lnet/minecraft/client/player/LocalPlayer;Lnet/minecraft/world/InteractionHand;Lnet/minecraft/world/phys/BlockHitResult;)Lnet/minecraft/world/InteractionResult;"
			)
	)
	private InteractionResult anchorSpeed$shortenChargeDelay(
			MultiPlayerGameMode gameMode, LocalPlayer player, InteractionHand hand, BlockHitResult hit, Operation<InteractionResult> original
	) {
		int before = anchorSpeed$charge(player, hit);
		InteractionResult result = original.call(gameMode, player, hand, hit);
		int after = anchorSpeed$charge(player, hit);

		// Only when this click added a charge and there is room for more. A full anchor keeps the
		// vanilla delay, because using it again sets the spawn point or, outside the Nether, explodes.
		if (before >= 0 && after > before && after < RespawnAnchorBlock.MAX_CHARGES
				&& ClientPlayNetworking.canSend(AnchorSpeed.Allowed.TYPE)) {
			this.rightClickDelay = CHARGE_DELAY;
		}

		return result;
	}

	/** The charge of the targeted Respawn Anchor, or -1 if the target is any other block. */
	@Unique
	private static int anchorSpeed$charge(LocalPlayer player, BlockHitResult hit) {
		BlockState state = player.level().getBlockState(hit.getBlockPos());
		return state.getBlock() instanceof RespawnAnchorBlock ? state.getValue(RespawnAnchorBlock.CHARGE) : -1;
	}
}
