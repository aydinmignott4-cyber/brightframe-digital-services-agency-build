package dev.anchorboost.hotbar;

import dev.anchorboost.config.AnchorBoostConfig;
import dev.anchorboost.render.Theme;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

/** The two items anchor PvP runs on. */
public enum TrackedItem {
    ANCHOR(Items.RESPAWN_ANCHOR, "anchor", Theme.ANCHOR),
    GLOWSTONE(Items.GLOWSTONE, "glowstone", Theme.GLOWSTONE);

    private final Item item;
    /** Used in translation keys. */
    public final String key;
    public final int color;
    /** For drawing its icon. */
    public final ItemStack icon;

    TrackedItem(Item item, String key, int color) {
        this.item = item;
        this.key = key;
        this.color = color;
        this.icon = new ItemStack(item);
    }

    public boolean matches(ItemStack stack) {
        return stack.is(item);
    }

    /** Whether this is either of the two. */
    public static boolean isTracked(ItemStack stack) {
        return ANCHOR.matches(stack) || GLOWSTONE.matches(stack);
    }

    /** The slot the player locked in settings, 1 to 9, or 0 for automatic. */
    public int preferredSlot(AnchorBoostConfig.Hotbar config) {
        return this == ANCHOR ? config.anchorSlot : config.glowstoneSlot;
    }

    public void setPreferredSlot(AnchorBoostConfig.Hotbar config, int slot) {
        if (this == ANCHOR) config.anchorSlot = slot;
        else config.glowstoneSlot = slot;
    }

    /** The slot the player last held it in, 1 to 9, or 0 if there isn't one yet. */
    public int rememberedSlot(AnchorBoostConfig.Hotbar config) {
        return this == ANCHOR ? config.lastAnchorSlot : config.lastGlowstoneSlot;
    }

    /** @return whether this is a different slot than before */
    boolean remember(AnchorBoostConfig.Hotbar config, int slot) {
        if (rememberedSlot(config) == slot) return false;
        if (this == ANCHOR) config.lastAnchorSlot = slot;
        else config.lastGlowstoneSlot = slot;
        return true;
    }
}
