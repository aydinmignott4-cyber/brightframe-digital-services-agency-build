package dev.anchorboost.hotbar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import dev.anchorboost.hotbar.ItemStatus.Place;
import org.junit.jupiter.api.Test;

class HotbarStateTest {
    @Test
    void reportsTheMostReachablePlace() {
        assertEquals(Place.HOTBAR, new ItemStatus(20, 1 << 4, true, 4).place());
        assertEquals(Place.OFF_HAND, new ItemStatus(20, 0, true, SlotChooser.NONE).place());
        assertEquals(Place.INVENTORY, new ItemStatus(20, 0, false, SlotChooser.NONE).place());
        assertEquals(Place.NOWHERE, ItemStatus.NONE.place());
    }

    @Test
    void knowsWhichSlotsHoldAnItem() {
        ItemStatus status = new ItemStatus(20, 1 << 2 | 1 << 8, false, 2);
        assertTrue(status.inSlot(2));
        assertTrue(status.inSlot(8));
        assertFalse(status.inSlot(0));
    }

    @Test
    void carryingMeansEitherItemAnywhere() {
        assertFalse(HotbarState.EMPTY.carrying());
        assertTrue(new HotbarState(new ItemStatus(1, 0, false, SlotChooser.NONE), ItemStatus.NONE, 0).carrying());
        assertTrue(new HotbarState(ItemStatus.NONE, new ItemStatus(1, 0, true, SlotChooser.NONE), 0).carrying());
    }

    @Test
    void changingTheSelectedSlotKeepsEverythingElse() {
        HotbarState moved = HotbarState.SAMPLE.withSelected(7);
        assertEquals(7, moved.selected());
        assertSame(HotbarState.SAMPLE.anchors(), moved.anchors());
        assertSame(HotbarState.SAMPLE, HotbarState.SAMPLE.withSelected(HotbarState.SAMPLE.selected()));
    }
}
