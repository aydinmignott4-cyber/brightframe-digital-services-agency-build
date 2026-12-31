package dev.anchorboost.hud;

import dev.anchorboost.config.AnchorBoostConfig;
import net.minecraft.client.AttackIndicatorStatus;
import net.minecraft.client.Options;
import net.minecraft.world.entity.HumanoidArm;

/** Where the HUD goes on this screen, in GUI pixels. */
public record HudSpot(float left, float top) {
    /** Everything the game stacks above the hotbar: experience, hearts, armor. */
    private static final int ABOVE_HOTBAR = 52;

    public static HudSpot find(AnchorBoostConfig.Hud style, Options options, int screenWidth, int screenHeight) {
        float width = HudView.width(style);
        float height = HudView.height(style);
        HudPlacement placement = style.placement;
        if (placement.equals(HudPlacement.DEFAULT)) {
            placement = besideHotbar(width, screenWidth, reservedBesideHotbar(
                    options.mainHand().get() == HumanoidArm.LEFT,
                    options.attackIndicator().get() == AttackIndicatorStatus.HOTBAR));
        }
        return new HudSpot(placement.left(screenWidth, width), placement.top(screenHeight, height));
    }

    /** Room the game itself needs right of the hotbar, for the off-hand slot or the attack indicator. */
    static int reservedBesideHotbar(boolean leftHanded, boolean indicatorOnHotbar) {
        if (leftHanded) return 29;
        return indicatorOnHotbar ? 24 : 0;
    }

    /** The default spot, or above the hotbar on the right if the screen is too narrow for it. */
    static HudPlacement besideHotbar(float hudWidth, int screenWidth, int reserved) {
        HudPlacement beside = HudPlacement.DEFAULT;
        float dx = beside.dx() + reserved;
        if (screenWidth / 2f + dx + hudWidth <= screenWidth) {
            return new HudPlacement(beside.x(), beside.y(), dx, beside.dy());
        }
        return new HudPlacement(HudPlacement.X.RIGHT, HudPlacement.Y.BOTTOM, beside.dy(), ABOVE_HOTBAR);
    }
}
