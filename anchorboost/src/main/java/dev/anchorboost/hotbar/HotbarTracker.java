package dev.anchorboost.hotbar;

import dev.anchorboost.config.AnchorBoostConfig;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.ItemStack;

/** Finds anchors and glowstone, and remembers which slots the player keeps them in. */
public final class HotbarTracker {
    private HotbarState state = HotbarState.EMPTY;

    public HotbarState state() {
        return state;
    }

    public void clear() {
        state = HotbarState.EMPTY;
    }

    /** @return whether a remembered slot changed and should be saved */
    public boolean update(Inventory inventory, AnchorBoostConfig.Hotbar config) {
        int selected = inventory.getSelectedSlot();
        ItemStack held = inventory.getSelectedItem();
        boolean learned = false;
        for (TrackedItem item : TrackedItem.values()) {
            if (item.matches(held)) learned |= item.remember(config, selected + 1);
        }
        state = new HotbarState(
                scan(inventory, TrackedItem.ANCHOR, config, selected),
                scan(inventory, TrackedItem.GLOWSTONE, config, selected),
                selected);
        return learned;
    }

    private static ItemStatus scan(Inventory inventory, TrackedItem item, AnchorBoostConfig.Hotbar config, int selected) {
        int count = 0;
        int slots = 0;
        for (int slot = 0; slot < Inventory.INVENTORY_SIZE; slot++) {
            ItemStack stack = inventory.getItem(slot);
            if (item.matches(stack)) {
                count += stack.getCount();
                if (Inventory.isHotbarSlot(slot)) slots |= 1 << slot;
            }
        }
        ItemStack offHand = inventory.getItem(Inventory.SLOT_OFFHAND);
        boolean inOffHand = item.matches(offHand);
        if (inOffHand) count += offHand.getCount();
        if (count == 0) return ItemStatus.NONE;
        int target = SlotChooser.choose(slots, item.preferredSlot(config) - 1, item.rememberedSlot(config) - 1, selected);
        return new ItemStatus(count, slots, inOffHand, target);
    }
}
