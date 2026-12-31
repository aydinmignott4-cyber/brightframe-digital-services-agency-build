package dev.anchorboost.gui;

import dev.anchorboost.AnchorBoostClient;
import dev.anchorboost.config.AnchorBoostConfig;
import dev.anchorboost.config.AnchorBoostConfig.TextFont;
import dev.anchorboost.config.AnchorBoostConfig.Visibility;
import dev.anchorboost.gui.widget.Control;
import dev.anchorboost.gui.widget.HueSlider;
import dev.anchorboost.gui.widget.KeyButton;
import dev.anchorboost.gui.widget.PushButton;
import dev.anchorboost.gui.widget.Segments;
import dev.anchorboost.gui.widget.Slider;
import dev.anchorboost.gui.widget.SlotPicker;
import dev.anchorboost.gui.widget.Swatches;
import dev.anchorboost.gui.widget.Switch;
import dev.anchorboost.hotbar.TrackedItem;
import dev.anchorboost.hud.HudPlacement;
import dev.anchorboost.input.AnchorBoostKeys;
import dev.anchorboost.render.Theme;
import dev.anchorboost.util.Colors;
import it.unimi.dsi.fastutil.booleans.BooleanConsumer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.function.BooleanSupplier;
import java.util.function.Consumer;
import java.util.function.IntConsumer;
import java.util.function.IntSupplier;
import java.util.function.Supplier;
import java.util.stream.Stream;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.resources.language.I18n;
import net.minecraft.network.chat.Component;

/** What's on each settings page. */
final class Pages {
    private static final String[] ACCENTS = {"cyan", "blue", "violet", "pink", "coral", "amber", "green", "white"};
    private static final String[] ACCENT_HEX = {
        "#2CE5F6", "#4C8DFF", "#A56BFF", "#FF5FA2", "#FF6B5E", "#FFC24B", "#5EE58A", "#F2F5FA"
    };
    private static final String[] TEXTS = {"white", "silver", "cyan", "amber", "green", "pink"};
    private static final String[] TEXT_HEX = {"#FFFFFF", "#C3CCDC", "#2CE5F6", "#FFC24B", "#5EE58A", "#FF8FC0"};

    private final SettingsScreen screen;
    private final int width;
    private final AnchorBoostConfig config = AnchorBoostClient.config();

    Pages(SettingsScreen screen, int width) {
        this.screen = screen;
        this.width = width;
    }

    List<Row> build(SettingsScreen.Page page) {
        return switch (page) {
            case ANCHORS -> anchors();
            case HOTBAR -> hotbar();
            case HUD -> hud();
            case KEYS -> keys();
        };
    }

    private List<Row> anchors() {
        AnchorBoostConfig.Anchors anchors = config.anchors;
        return List.of(
                toggle("instant_clear", () -> anchors.instantClear, on -> anchors.instantClear = on),
                toggle("steady_hand", () -> anchors.steadyHand, on -> anchors.steadyHand = on));
    }

    private List<Row> hotbar() {
        AnchorBoostConfig.Hotbar hotbar = config.hotbar;
        return List.of(
                slot("anchor_slot", TrackedItem.ANCHOR),
                slot("glowstone_slot", TrackedItem.GLOWSTONE),
                toggle("mark_slots", () -> hotbar.markSlots, on -> hotbar.markSlots = on));
    }

    private List<Row> hud() {
        AnchorBoostConfig.Hud hud = config.hud;
        List<Segments.Option<Visibility>> times = Stream.of(Visibility.values())
                .map(time -> new Segments.Option<>(time, name("hud_when." + lower(time)))).toList();
        List<Segments.Option<TextFont>> fonts = Stream.of(TextFont.values())
                .map(font -> new Segments.Option<>(font, name("hud_font." + lower(font)))).toList();
        return List.of(
                toggle("hud_show", () -> hud.enabled, on -> hud.enabled = on),
                row("hud_when", new Segments<>(name("hud_when"), times, () -> hud.visibility, saving(time -> hud.visibility = time))),
                row("hud_position", new PushButton(name("hud_position.move"), false, screen::moveHud),
                        new PushButton(name("hud_position.reset"), false, () -> {
                            hud.placement = HudPlacement.DEFAULT;
                            screen.settingChanged();
                        })),
                row("hud_size", percent("hud_size", AnchorBoostConfig.MIN_SCALE, AnchorBoostConfig.MAX_SCALE,
                        () -> hud.scale, size -> hud.scale = size)),
                row("hud_accent",
                        new Swatches(name("hud_accent"), swatches(ACCENTS, ACCENT_HEX), () -> hud.accentColor, saving(hex -> hud.accentColor = hex)),
                        new HueSlider(name("hud_accent.any"), ACCENTS.length * 17, () -> hud.accentColor, saving(hex -> hud.accentColor = hex))),
                row("hud_background", percent("hud_background", 0, 100, () -> hud.backgroundOpacity, amount -> hud.backgroundOpacity = amount)),
                row("hud_font", new Segments<>(name("hud_font"), fonts, () -> hud.font, saving(font -> hud.font = font))),
                row("hud_text_color",
                        new Swatches(name("hud_text_color"), swatches(TEXTS, TEXT_HEX), () -> hud.textColor, saving(hex -> hud.textColor = hex))),
                toggle("hud_shadow", () -> hud.textShadow, on -> hud.textShadow = on),
                toggle("hud_strip", () -> hud.slotStrip, on -> hud.slotStrip = on));
    }

    private List<Row> keys() {
        List<Row> rows = new ArrayList<>();
        for (KeyMapping mapping : AnchorBoostKeys.ALL) {
            KeyButton[] button = new KeyButton[1];
            button[0] = new KeyButton(mapping, () -> screen.isListeningFor(button[0]), () -> screen.listenFor(button[0]));
            rows.add(new Row(I18n.get(mapping.getName()), () -> clash(mapping), Theme.WARN, List.of(button[0])));
        }
        PushButton reset = new PushButton(name("keys_reset.button"), false, () -> {
            AnchorBoostKeys.resetAll();
            screen.layoutRows();
        });
        rows.add(new Row(I18n.get("anchorboost.settings.keys_reset"), note("keys_reset"), Theme.MUTED, List.of(reset)));
        return rows;
    }

    private static String clash(KeyMapping mapping) {
        List<String> others = AnchorBoostKeys.sharedWith(mapping);
        return others.isEmpty() ? "" : I18n.get("anchorboost.keys.also_used_by", String.join(", ", others));
    }

    private Row toggle(String key, BooleanSupplier value, BooleanConsumer change) {
        return row(key, new Switch(name(key), value, on -> {
            change.accept(on);
            screen.settingChanged();
        }));
    }

    private Row slot(String key, TrackedItem item) {
        return row(key, new SlotPicker(name(key), item, () -> item.preferredSlot(config.hotbar), slot -> {
            item.setPreferredSlot(config.hotbar, slot);
            screen.settingChanged();
        }));
    }

    private Slider percent(String key, int min, int max, IntSupplier value, IntConsumer change) {
        return new Slider(name(key), Math.min(110, width / 3), min, max, 5, value, amount -> {
            change.accept(amount);
            screen.settingChanged();
        });
    }

    private <T> Consumer<T> saving(Consumer<T> change) {
        return value -> {
            change.accept(value);
            screen.settingChanged();
        };
    }

    private static Row row(String key, Control... controls) {
        return new Row(name(key).getString(), note(key), Theme.MUTED, List.of(controls));
    }

    private static Component name(String key) {
        return Component.translatable("anchorboost.settings." + key);
    }

    private static Supplier<String> note(String key) {
        String full = "anchorboost.settings." + key + ".note";
        return () -> I18n.exists(full) ? I18n.get(full) : "";
    }

    private static List<Swatches.Swatch> swatches(String[] names, String[] hex) {
        List<Swatches.Swatch> swatches = new ArrayList<>();
        for (int i = 0; i < hex.length; i++) {
            swatches.add(new Swatches.Swatch(hex[i], Colors.parse(hex[i]), Component.translatable("anchorboost.color." + names[i])));
        }
        return swatches;
    }

    private static String lower(Enum<?> value) {
        return value.name().toLowerCase(Locale.ROOT);
    }
}
