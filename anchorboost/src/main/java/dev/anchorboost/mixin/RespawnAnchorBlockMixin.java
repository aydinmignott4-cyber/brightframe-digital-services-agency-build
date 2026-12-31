package dev.anchorboost.mixin;

import dev.anchorboost.anchor.InstantClear;
import net.minecraft.core.BlockPos;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.RespawnAnchorBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Fabric's block-use event fires before the game starts predicting, so a change made there would never be
 * corrected by the server. This has to run inside the interaction itself.
 */
@Mixin(RespawnAnchorBlock.class)
abstract class RespawnAnchorBlockMixin {
    @Inject(method = "useWithoutItem", at = @At("RETURN"))
    private void anchorboost$clearDetonatedAnchor(BlockState state, Level level, BlockPos pos, Player player,
            BlockHitResult hit, CallbackInfoReturnable<InteractionResult> result) {
        if (result.getReturnValue().consumesAction()) InstantClear.afterUse(level, pos, player);
    }
}
