package dev.anchorboost.anchor;

import dev.anchorboost.AnchorBoostClient;
import net.minecraft.client.Minecraft;
import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.dimension.BuiltinDimensionTypes;

/**
 * Takes a detonated anchor off the screen without waiting for the server's reply.
 *
 * <p>Minecraft already predicts block changes this way when you place or break something: it shows the
 * result at once and corrects it if the server disagrees. It just doesn't do that for detonated anchors,
 * so the old block sits there for a full round trip and gets in the way of the next one. This makes the
 * same kind of prediction, inside the game's own right-click handling. It sends nothing extra, and the
 * server still decides what really happened.
 */
public final class InstantClear {
    private InstantClear() {}

    /** Called when the game has just handled a right click on a charged anchor. */
    public static void afterUse(Level level, BlockPos pos, Player player) {
        if (!level.isClientSide() || player != Minecraft.getInstance().player) return;
        if (AnchorBoostClient.config().anchors.instantClear && detonates(level)) {
            level.removeBlock(pos, false);
        }
    }

    /**
     * Anchors set a spawn point in the Nether and blow up everywhere else. The server doesn't tell
     * clients which one applies in a custom dimension. If this guesses wrong there, the game puts the
     * anchor back as soon as the server answers.
     */
    private static boolean detonates(Level level) {
        return !level.dimensionTypeRegistration().is(BuiltinDimensionTypes.NETHER);
    }
}
