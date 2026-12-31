package dev.anchorboost.hud;

/**
 * Where the HUD sits, stored relative to the nearest edge or the middle of the screen. That keeps it
 * next to the hotbar or tucked in a corner when the window or GUI scale changes.
 *
 * @param x which part of the screen the horizontal offset counts from
 * @param y which part of the screen the vertical offset counts from
 * @param dx distance in GUI pixels from that horizontal reference
 * @param dy distance in GUI pixels from that vertical reference
 */
public record HudPlacement(X x, Y y, float dx, float dy) {
    /** Just right of the hotbar, which is 182 pixels wide and centered. */
    public static final HudPlacement DEFAULT = new HudPlacement(X.RIGHT_OF_CENTER, Y.BOTTOM, 97, 2);

    private static final float LIMIT = 10_000;

    public enum X {
        /** Left edge of the HUD to the left edge of the screen. */
        LEFT,
        /** Right edge of the HUD to the middle of the screen. */
        LEFT_OF_CENTER,
        /** Middle to middle. */
        CENTER,
        /** Left edge of the HUD to the middle of the screen. */
        RIGHT_OF_CENTER,
        /** Right edge of the HUD to the right edge of the screen. */
        RIGHT
    }

    public enum Y {
        TOP,
        MIDDLE,
        BOTTOM
    }

    /** Left edge of the HUD in GUI pixels, kept on screen. */
    public float left(float screenWidth, float hudWidth) {
        float center = screenWidth / 2;
        float left = switch (x) {
            case LEFT -> dx;
            case LEFT_OF_CENTER -> center - dx - hudWidth;
            case CENTER -> center + dx - hudWidth / 2;
            case RIGHT_OF_CENTER -> center + dx;
            case RIGHT -> screenWidth - dx - hudWidth;
        };
        return keepInside(left, screenWidth - hudWidth);
    }

    /** Top edge of the HUD in GUI pixels, kept on screen. */
    public float top(float screenHeight, float hudHeight) {
        float top = switch (y) {
            case TOP -> dy;
            case MIDDLE -> screenHeight / 2 + dy - hudHeight / 2;
            case BOTTOM -> screenHeight - dy - hudHeight;
        };
        return keepInside(top, screenHeight - hudHeight);
    }

    /** The placement that puts the HUD at this position, pinned to whatever it is closest to. */
    public static HudPlacement at(float left, float top, float screenWidth, float screenHeight, float hudWidth, float hudHeight) {
        left = keepInside(left, screenWidth - hudWidth);
        top = keepInside(top, screenHeight - hudHeight);

        float right = left + hudWidth;
        float center = screenWidth / 2;
        X x;
        float dx;
        if (left < center && right > center) {
            x = X.CENTER;
            dx = left + hudWidth / 2 - center;
        } else if (left >= center) {
            boolean nearEdge = screenWidth - right < left - center;
            x = nearEdge ? X.RIGHT : X.RIGHT_OF_CENTER;
            dx = nearEdge ? screenWidth - right : left - center;
        } else {
            boolean nearEdge = left < center - right;
            x = nearEdge ? X.LEFT : X.LEFT_OF_CENTER;
            dx = nearEdge ? left : center - right;
        }

        float middle = top + hudHeight / 2;
        Y y;
        float dy;
        if (middle < screenHeight / 3) {
            y = Y.TOP;
            dy = top;
        } else if (middle > screenHeight * 2 / 3) {
            y = Y.BOTTOM;
            dy = screenHeight - top - hudHeight;
        } else {
            y = Y.MIDDLE;
            dy = middle - screenHeight / 2;
        }
        return new HudPlacement(x, y, dx, dy);
    }

    /** Falls back to the default if a hand-edited file left something missing or unusable. */
    public HudPlacement normalize() {
        boolean usable = x != null && y != null && Math.abs(dx) <= LIMIT && Math.abs(dy) <= LIMIT;
        return usable ? this : DEFAULT;
    }

    private static float keepInside(float value, float max) {
        return Math.max(0, Math.min(value, max));
    }
}
