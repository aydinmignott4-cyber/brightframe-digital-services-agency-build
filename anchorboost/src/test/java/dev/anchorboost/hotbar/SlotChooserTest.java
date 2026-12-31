package dev.anchorboost.hotbar;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class SlotChooserTest {
    private static int slots(int... numbers) {
        int mask = 0;
        for (int n : numbers) mask |= 1 << n;
        return mask;
    }

    @Test
    void lockedSlotWinsWhenItHoldsTheItem() {
        assertEquals(5, SlotChooser.choose(slots(1, 5, 7), 5, 1, 7));
    }

    @Test
    void lockedSlotIsSkippedWhenItIsEmpty() {
        assertEquals(1, SlotChooser.choose(slots(1, 7), 5, SlotChooser.NONE, 0));
    }

    @Test
    void staysPutWhenAlreadyHoldingTheItem() {
        assertEquals(7, SlotChooser.choose(slots(1, 7), SlotChooser.NONE, 1, 7));
    }

    @Test
    void goesBackToTheRememberedSlot() {
        assertEquals(6, SlotChooser.choose(slots(2, 6), SlotChooser.NONE, 6, 0));
    }

    @Test
    void takesTheFirstSlotWithNothingElseToGoOn() {
        assertEquals(2, SlotChooser.choose(slots(2, 6), SlotChooser.NONE, 4, 0));
    }

    @Test
    void reportsNoneWhenTheItemIsNotOnTheHotbar() {
        assertEquals(SlotChooser.NONE, SlotChooser.choose(0, 3, 3, 3));
    }

    @Test
    void ignoresBitsAboveTheHotbar() {
        assertEquals(SlotChooser.NONE, SlotChooser.choose(1 << 9, 9, 9, 9));
    }
}
