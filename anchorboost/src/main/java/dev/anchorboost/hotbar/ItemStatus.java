package dev.anchorboost.hotbar;

/**
 * How much of an item the player carries and where it is.
 *
 * @param count everything in the inventory, including the off hand
 * @param hotbarSlots bit 0 to 8 is set when that hotbar slot holds the item
 * @param offHand whether the off hand holds it
 * @param target the slot its select key goes to, 0 to 8, or {@link SlotChooser#NONE}
 */
public record ItemStatus(int count, int hotbarSlots, boolean offHand, int target) {
    public static final ItemStatus NONE = new ItemStatus(0, 0, false, SlotChooser.NONE);

    /** The most reachable place the item is in. */
    public enum Place {
        HOTBAR,
        OFF_HAND,
        INVENTORY,
        NOWHERE
    }

    public Place place() {
        if (hotbarSlots != 0) return Place.HOTBAR;
        if (offHand) return Place.OFF_HAND;
        return count > 0 ? Place.INVENTORY : Place.NOWHERE;
    }

    public boolean inSlot(int slot) {
        return SlotChooser.holds(hotbarSlots, slot);
    }
}
