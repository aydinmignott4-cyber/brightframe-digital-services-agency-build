package dev.anchorboost.hud;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class HudSpotTest {
    private static final float W = 117;
    private static final float HALF_HOTBAR = 91;

    @Test
    void usesTheNormalSpotWhenNothingIsInTheWay() {
        assertEquals(HudPlacement.DEFAULT, HudSpot.besideHotbar(W, 640, 0));
    }

    @Test
    void makesRoomForTheOffHandSlotOfLeftHandedPlayers() {
        int reserved = HudSpot.reservedBesideHotbar(true, false);
        float left = HudSpot.besideHotbar(W, 640, reserved).left(640, W);
        assertTrue(left >= 320 + HALF_HOTBAR + 29, "the off-hand slot ends 29 pixels right of the hotbar");
    }

    @Test
    void makesRoomForTheAttackIndicator() {
        int reserved = HudSpot.reservedBesideHotbar(false, true);
        float left = HudSpot.besideHotbar(W, 640, reserved).left(640, W);
        assertTrue(left >= 320 + HALF_HOTBAR + 24, "the indicator ends 24 pixels right of the hotbar");
        assertEquals(0, HudSpot.reservedBesideHotbar(false, false));
    }

    @Test
    void movesAboveTheHotbarWhenTheWindowIsTooNarrow() {
        HudPlacement placement = HudSpot.besideHotbar(W, 320, 0);
        float left = placement.left(320, W);
        float bottom = placement.top(240, 37) + 37;
        assertTrue(left >= 0 && left + W <= 320);
        assertTrue(bottom <= 240 - 50, "clears the hotbar, hearts, and armor");
    }

    @Test
    void neverOverlapsTheHotbarAtAnyWidthOrSize() {
        for (int screen = 320; screen <= 1920; screen += 10) {
            for (float width = W / 2; width <= W * 2; width += 9) {
                for (int reserved : new int[] {0, 24, 29}) {
                    HudPlacement placement = HudSpot.besideHotbar(width, screen, reserved);
                    float left = placement.left(screen, width);
                    boolean above = placement.dy() > 50;
                    assertTrue(above || left >= screen / 2f + HALF_HOTBAR + reserved, screen + " wide, HUD " + width);
                    assertTrue(left + width <= screen + 0.01f);
                }
            }
        }
    }
}
