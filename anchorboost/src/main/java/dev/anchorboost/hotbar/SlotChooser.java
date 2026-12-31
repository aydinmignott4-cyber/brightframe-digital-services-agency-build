package dev.anchorboost.hotbar;

/** Decides which hotbar slot a select key goes to. Slots here are 0 to 8. */
public final class SlotChooser {
    public static final int NONE = -1;

    private SlotChooser() {}

    /**
     * @param slotsWithItem bit 0 to 8 is set when that hotbar slot holds the item
     * @param preferred the slot the player locked in settings, or {@link #NONE}
     * @param remembered the slot the player last held the item in, or {@link #NONE}
     * @param selected the slot the player is on now
     * @return the slot to select, or {@link #NONE} if the item isn't on the hotbar
     */
    public static int choose(int slotsWithItem, int preferred, int remembered, int selected) {
        if (holds(slotsWithItem, preferred)) return preferred;
        if (holds(slotsWithItem, selected)) return selected;
        if (holds(slotsWithItem, remembered)) return remembered;
        int hotbar = slotsWithItem & 0x1FF;
        return hotbar == 0 ? NONE : Integer.numberOfTrailingZeros(hotbar);
    }

    public static boolean holds(int slotsWithItem, int slot) {
        return slot >= 0 && slot < 9 && (slotsWithItem & 1 << slot) != 0;
    }
}
