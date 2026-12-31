package dev.anchorboost.util;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class SmoothTest {
    @Test
    void sameResultAtAnyFrameRate() {
        Smooth slow = new Smooth(0, 40);
        Smooth fast = new Smooth(0, 40);
        slow.toward(1, 0);
        fast.toward(1, 0);
        slow.toward(1, 80);
        for (int t = 1; t <= 80; t++) fast.toward(1, t);
        assertEquals(0.75f, slow.value(), 0.001f);
        assertEquals(slow.value(), fast.value(), 0.001f);
    }

    @Test
    void settlesExactlyOnTheTarget() {
        Smooth smooth = new Smooth(0, 30);
        for (int t = 0; t < 1000; t += 16) smooth.toward(1, t);
        assertEquals(1f, smooth.value());
    }
}
