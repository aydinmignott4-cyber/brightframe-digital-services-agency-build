package dev.anchorboost.mixin;

import dev.anchorboost.AnchorBoostClient;
import dev.anchorboost.hotbar.TrackedItem;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.client.renderer.ItemInHandRenderer;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Keeps the hand raised for anchors and glowstone. Only the drawing changes: attack cooldown, timing, and
 * everything the server sees stay the same. Other items keep their normal animation.
 */
@Mixin(ItemInHandRenderer.class)
abstract class ItemInHandRendererMixin {
    @Shadow @Final private Minecraft minecraft;
    @Shadow private ItemStack mainHandItem;
    @Shadow private ItemStack offHandItem;
    @Shadow private float mainHandHeight;
    @Shadow private float oMainHandHeight;
    @Shadow private float offHandHeight;
    @Shadow private float oOffHandHeight;

    @Inject(method = "tick", at = @At("TAIL"))
    private void anchorboost$steadyHand(CallbackInfo info) {
        LocalPlayer player = minecraft.player;
        if (player == null || player.isHandsBusy() || !AnchorBoostClient.config().anchors.steadyHand) return;
        ItemStack main = player.getMainHandItem();
        if (TrackedItem.isTracked(main)) {
            mainHandItem = main;
            mainHandHeight = 1;
            oMainHandHeight = 1;
        }
        ItemStack off = player.getOffhandItem();
        if (TrackedItem.isTracked(off)) {
            offHandItem = off;
            offHandHeight = 1;
            oOffHandHeight = 1;
        }
    }
}
