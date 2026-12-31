package dev.anchorboost.hotbar;

/**
 * What the HUD shows, captured once per tick.
 *
 * @param selected the slot the player is on, 0 to 8
 */
public record HotbarState(ItemStatus anchors, ItemStatus glowstone, int selected) {
    public static final HotbarState EMPTY = new HotbarState(ItemStatus.NONE, ItemStatus.NONE, 0);

    /** A typical kit, for the settings preview and the HUD editor. */
    public static final HotbarState SAMPLE =
            new HotbarState(new ItemStatus(12, 1 << 3, false, 3), new ItemStatus(64, 1 << 4, false, 4), 3);

    public ItemStatus of(TrackedItem item) {
        return item == TrackedItem.ANCHOR ? anchors : glowstone;
    }

    public HotbarState withSelected(int slot) {
        return slot == selected ? this : new HotbarState(anchors, glowstone, slot);
    }

    public boolean carrying() {
        return anchors.count() + glowstone.count() > 0;
    }

    /** Whether the item is in either hand. */
    public boolean holding(TrackedItem item) {
        return of(item).inSlot(selected) || of(item).offHand();
    }

    public boolean holdingAny() {
        return holding(TrackedItem.ANCHOR) || holding(TrackedItem.GLOWSTONE);
    }
}
