package dev.anchorboost.hud;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import dev.anchorboost.hud.HudPlacement.X;
import dev.anchorboost.hud.HudPlacement.Y;
import org.junit.jupiter.api.Test;

class HudPlacementTest {
    private static final float W = 120;
    private static final float H = 38;

    @Test
    void dropAndResolveReturnTheSameSpot() {
        for (float left = 0; left <= 640 - W; left += 7) {
            for (float top = 0; top <= 360 - H; top += 7) {
                HudPlacement placement = HudPlacement.at(left, top, 640, 360, W, H);
                assertEquals(left, placement.left(640, W), 0.01f);
                assertEquals(top, placement.top(360, H), 0.01f);
            }
        }
    }

    @Test
    void defaultStaysBesideTheHotbarAtEveryWindowSize() {
        for (float width : new float[] {480, 640, 960, 1920}) {
            assertEquals(width / 2 + 97, HudPlacement.DEFAULT.left(width, W), 0.01f);
        }
    }

    @Test
    void neverLeavesTheScreen() {
        HudPlacement far = new HudPlacement(X.RIGHT_OF_CENTER, Y.TOP, 900, 900);
        assertEquals(320 - W, far.left(320, W), 0.01f);
        assertEquals(240 - H, far.top(240, H), 0.01f);
        // A HUD larger than the window still shows its top left corner.
        assertEquals(0, far.left(100, W), 0.01f);
    }

    @Test
    void cornersAndCenterPinToTheRightPlace() {
        assertEquals(X.LEFT, HudPlacement.at(4, 4, 640, 360, W, H).x());
        assertEquals(X.RIGHT, HudPlacement.at(640 - W - 4, 4, 640, 360, W, H).x());
        assertEquals(X.CENTER, HudPlacement.at(260, 4, 640, 360, W, H).x());
        assertEquals(X.RIGHT_OF_CENTER, HudPlacement.at(330, 4, 640, 360, W, H).x());
        assertEquals(X.LEFT_OF_CENTER, HudPlacement.at(190, 4, 640, 360, W, H).x());
        assertEquals(Y.TOP, HudPlacement.at(0, 4, 640, 360, W, H).y());
        assertEquals(Y.MIDDLE, HudPlacement.at(0, 160, 640, 360, W, H).y());
        assertEquals(Y.BOTTOM, HudPlacement.at(0, 318, 640, 360, W, H).y());
    }

    @Test
    void centeredHudStaysCenteredWhenItGrows() {
        HudPlacement placement = HudPlacement.at((640 - W) / 2, 4, 640, 360, W, H);
        assertEquals((640 - W * 2) / 2, placement.left(640, W * 2), 0.01f);
    }

    @Test
    void brokenValuesFallBackToTheDefault() {
        assertEquals(HudPlacement.DEFAULT, new HudPlacement(null, Y.TOP, 0, 0).normalize());
        assertEquals(HudPlacement.DEFAULT, new HudPlacement(X.LEFT, Y.TOP, Float.NaN, 0).normalize());
        HudPlacement fine = new HudPlacement(X.LEFT, Y.TOP, 3, 4);
        assertTrue(fine == fine.normalize());
    }
}
