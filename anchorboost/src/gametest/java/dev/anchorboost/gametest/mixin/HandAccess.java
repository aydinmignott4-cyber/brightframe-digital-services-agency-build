package dev.anchorboost.gametest.mixin;

import net.minecraft.client.renderer.ItemInHandRenderer;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;

@Mixin(ItemInHandRenderer.class)
public interface HandAccess {
    @Accessor("mainHandHeight")
    float anchorboost$mainHandHeight();

    @Accessor("mainHandItem")
    ItemStack anchorboost$mainHandItem();
}
