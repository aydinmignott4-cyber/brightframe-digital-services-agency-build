package dev.anchorboost.compat;

import com.terraformersmc.modmenu.api.ConfigScreenFactory;
import com.terraformersmc.modmenu.api.ModMenuApi;
import dev.anchorboost.gui.SettingsScreen;

/** Gives AnchorBoost a settings button in Mod Menu. Only loaded when Mod Menu is installed. */
public final class ModMenuPage implements ModMenuApi {
    @Override
    public ConfigScreenFactory<?> getModConfigScreenFactory() {
        return SettingsScreen::new;
    }
}
