package dev.anchorboost.input;

import com.mojang.blaze3d.platform.InputConstants;
import dev.anchorboost.AnchorBoostClient;
import java.util.ArrayList;
import java.util.List;
import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.client.resources.language.I18n;

/** The mod's keys. They are normal key binds, so they show up in Minecraft's Controls menu too. */
public final class AnchorBoostKeys {
    private static final KeyMapping.Category CATEGORY = KeyMapping.Category.register(AnchorBoostClient.id("keys"));

    // Neither Minecraft nor Iris uses any of these. R would reload Iris's shaders in the middle of a fight.
    public static final KeyMapping SELECT_ANCHOR = create("select_anchor", InputConstants.KEY_V, 0);
    public static final KeyMapping SELECT_GLOWSTONE = create("select_glowstone", InputConstants.KEY_B, 1);
    public static final KeyMapping TOGGLE_HUD = create("toggle_hud", InputConstants.KEY_H, 2);
    public static final KeyMapping OPEN_SETTINGS = create("open_settings", InputConstants.KEY_RSHIFT, 3);

    public static final List<KeyMapping> ALL = List.of(SELECT_ANCHOR, SELECT_GLOWSTONE, TOGGLE_HUD, OPEN_SETTINGS);

    private AnchorBoostKeys() {}

    public static void register() {
        ALL.forEach(KeyBindingHelper::registerKeyBinding);
    }

    /** Changes a key the way Minecraft's Controls menu does, and saves it with the other key binds. */
    public static void bind(KeyMapping mapping, InputConstants.Key key) {
        mapping.setKey(key);
        KeyMapping.resetMapping();
        Minecraft.getInstance().options.save();
    }

    public static void resetAll() {
        ALL.forEach(mapping -> mapping.setKey(mapping.getDefaultKey()));
        KeyMapping.resetMapping();
        Minecraft.getInstance().options.save();
    }

    /**
     * Names of other controls on the same key. Debug keys only work while F3 is held, so they never
     * clash with these.
     */
    public static List<String> sharedWith(KeyMapping mapping) {
        List<String> names = new ArrayList<>();
        if (mapping.isUnbound()) return names;
        for (KeyMapping other : Minecraft.getInstance().options.keyMappings) {
            if (other != mapping && other.same(mapping) && other.getCategory() != KeyMapping.Category.DEBUG) {
                names.add(I18n.get(other.getName()));
            }
        }
        return names;
    }

    private static KeyMapping create(String name, int key, int order) {
        return new KeyMapping("key.anchorboost." + name, InputConstants.Type.KEYSYM, key, CATEGORY, order);
    }
}
