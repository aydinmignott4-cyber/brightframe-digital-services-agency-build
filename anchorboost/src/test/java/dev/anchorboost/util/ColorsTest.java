package dev.anchorboost.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class ColorsTest {
    @Test
    void hexRoundTrips() {
        assertEquals(0xFF2CE5F6, Colors.parse("#2CE5F6"));
        assertEquals("#2CE5F6", Colors.toHex(0xFF2CE5F6));
        assertEquals("#00000A", Colors.toHex(0x0000000A));
    }

    @Test
    void hueRoundTrips() {
        for (int i = 0; i < 360; i++) {
            float hue = i / 360f;
            float back = Colors.hueOf(Colors.fromHue(hue));
            float distance = Math.abs(hue - back);
            assertEquals(0, Math.min(distance, 1 - distance), 0.004f, "hue " + i);
        }
        assertEquals(-1, Colors.hueOf(0xFFFFFFFF));
    }

    @Test
    void mixAndFade() {
        assertEquals(0xFF808080, Colors.mix(0xFF000000, 0xFFFFFFFF, 0.5f));
        assertEquals(0xFF000000, Colors.mix(0xFF000000, 0xFFFFFFFF, -3));
        assertEquals(0x80FFFFFF, Colors.fade(0xFFFFFFFF, 0.5f));
        assertEquals(0x40123456, Colors.fade(0x80123456, 0.5f));
    }

    @Test
    void textOnEveryHueStaysReadable() {
        for (int i = 0; i < 360; i++) {
            int background = Colors.fromHue(i / 360f);
            double contrast = Colors.contrast(background, Colors.readableOn(background));
            assertTrue(contrast >= 4.5, "contrast " + contrast + " at hue " + i);
        }
    }
}
