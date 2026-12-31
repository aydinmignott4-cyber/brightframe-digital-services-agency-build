package dev.anchorboost.gui;

import com.mojang.blaze3d.platform.InputConstants;
import dev.anchorboost.AnchorBoostClient;
import dev.anchorboost.config.AnchorBoostConfig;
import dev.anchorboost.gui.widget.Control;
import dev.anchorboost.gui.widget.KeyButton;
import dev.anchorboost.gui.widget.TabButton;
import dev.anchorboost.hotbar.HotbarState;
import dev.anchorboost.hud.HudView;
import dev.anchorboost.input.AnchorBoostKeys;
import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import dev.anchorboost.render.Typeface;
import dev.anchorboost.util.Colors;
import dev.anchorboost.util.Smooth;
import java.util.List;
import net.minecraft.client.gui.ComponentPath;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.client.resources.language.I18n;
import net.minecraft.network.chat.Component;
import net.minecraft.util.Util;
import org.joml.Matrix3x2fStack;
import org.jspecify.annotations.Nullable;

/** The settings menu. The game keeps running behind it. */
public final class SettingsScreen extends Screen {
    private static final String NAME = "AnchorBoost";
    private static final int RAIL_WIDTH = 104;
    private static final int TABS_TOP = 39;
    private static final int TAB_STEP = 24;
    private static final int PAGE_TOP = 6;
    private static final int PREVIEW_HEIGHT = 78;
    private static final int PREVIEW_SPACE = PAGE_TOP + 6 + PREVIEW_HEIGHT;

    /** Opens where the player left off. */
    private static Page page = Page.ANCHORS;

    private final @Nullable Screen parent;
    private final HudView previewView = new HudView();
    private final Smooth shown = new Smooth(0, 35);
    private final Smooth pageShown = new Smooth(0, 35);
    private final Smooth highlight = new Smooth(page.ordinal(), 30);
    private final Smooth scroll = new Smooth(0, 35);

    private int panelLeft;
    private int panelTop;
    private int panelWidth;
    private int panelHeight;
    private int railWidth;
    private float nameSize;
    private int pageLeft;
    private int pageWidth;
    private int contentHeight;
    private float scrollGoal;
    private boolean draggingBar;
    private List<Row> rows = List.of();
    private @Nullable KeyButton listening;

    public SettingsScreen(@Nullable Screen parent) {
        super(Component.translatable("anchorboost.settings.title"));
        this.parent = parent;
    }

    @Override
    protected void init() {
        panelWidth = Math.min(440, width - 24);
        panelHeight = Math.min(262, height - 20);
        panelLeft = (width - panelWidth) / 2;
        panelTop = (height - panelHeight) / 2;
        boolean narrow = panelWidth < 380;
        railWidth = narrow ? 88 : RAIL_WIDTH;
        nameSize = 13;
        while (nameSize > 8 && Painter.measure(Typeface.SEMIBOLD, nameSize, NAME) > railWidth - 38) nameSize -= 0.5f;
        int margin = narrow ? 10 : 16;
        pageLeft = panelLeft + railWidth + margin;
        pageWidth = panelWidth - railWidth - margin * 2;
        for (Page tab : Page.values()) {
            TabButton button = new TabButton(tab.title(), railWidth - 16, () -> page == tab, () -> show(tab));
            button.setPosition(panelLeft + 8, panelTop + TABS_TOP + tab.ordinal() * TAB_STEP);
            addRenderableWidget(button);
        }
        rows = List.of();
        show(page);
    }

    private void show(Page next) {
        rows.forEach(row -> row.controls.forEach(this::removeWidget));
        page = next;
        listening = null;
        scrollGoal = 0;
        scroll.jumpTo(0);
        pageShown.jumpTo(0);
        rows = new Pages(this, pageWidth).build(next);
        // Rows draw their own controls, clipped to the page, so these are only added for input.
        rows.forEach(row -> row.controls.forEach(this::addWidget));
        layoutRows();
    }

    /** Sizes the rows again after something changed their text. */
    void layoutRows() {
        contentHeight = 0;
        for (Row row : rows) {
            row.layout(pageWidth);
            contentHeight += row.height;
        }
        scrollBy(0);
    }

    void settingChanged() {
        AnchorBoostClient.configChanged();
    }

    void moveHud() {
        minecraft.setScreen(new HudEditorScreen(this));
    }

    // Drawing

    @Override
    public void renderBackground(GuiGraphics graphics, int mouseX, int mouseY, float delta) {
        if (minecraft.level == null) renderPanorama(graphics, delta);
        renderBlurredBackground(graphics);
        graphics.fill(0, 0, width, height, Colors.fade(0x8C060810, shown.value()));
        minecraft.gui.renderDeferredSubtitles();
    }

    @Override
    public void render(GuiGraphics graphics, int mouseX, int mouseY, float delta) {
        long now = Util.getMillis();
        float visible = shown.toward(1, now);
        Matrix3x2fStack pose = graphics.pose();
        pose.pushMatrix();
        float zoom = 0.96f + 0.04f * visible;
        pose.translate(width / 2f, height / 2f);
        pose.scale(zoom);
        pose.translate(-width / 2f, -height / 2f);
        try (Painter painter = new Painter(graphics, panelLeft, panelTop, 1)) {
            drawPanel(painter.opacity(visible), now);
        }
        drawPage(graphics, mouseX, mouseY, delta, visible * pageShown.toward(1, now), now);
        children().forEach(child -> {
            if (child instanceof TabButton tab) {
                tab.setAlpha(visible);
                tab.render(graphics, mouseX, mouseY, delta);
            }
        });
        pose.popMatrix();
    }

    private void drawPanel(Painter painter, long now) {
        painter.round(0, 0, railWidth, panelHeight, 7, true, false, Theme.RAIL);
        painter.round(railWidth, 0, panelWidth - railWidth, panelHeight, 7, false, true, Theme.BASE);
        painter.mark(12, 12, 14, Theme.CYAN);
        painter.text(Typeface.SEMIBOLD, nameSize, NAME, 32, painter.middle(19, nameSize), Theme.TEXT);
        float highlightTop = TABS_TOP + highlight.toward(page.ordinal(), now) * TAB_STEP;
        painter.round(8, highlightTop, railWidth - 16, 22, 5, Theme.CYAN_WASH);

        boolean failed = AnchorBoostClient.couldNotSave();
        String status = I18n.get(failed ? "anchorboost.settings.save_failed" : "anchorboost.settings.saves_itself");
        List<String> lines = Painter.wrap(Typeface.MEDIUM, 8, status, railWidth - 28);
        float baseline = panelHeight - 13 - (lines.size() - 1) * 10;
        for (String line : lines) {
            painter.text(Typeface.MEDIUM, 8, line, 16, baseline, failed ? Theme.WARN : Theme.FAINT);
            baseline += 10;
        }
    }

    private void drawPage(GuiGraphics graphics, int mouseX, int mouseY, float delta, float opacity, long now) {
        if (page == Page.HUD) drawPreview(graphics, opacity, now);
        int top = viewTop();
        int bottom = panelTop + panelHeight;
        float offset = scroll.toward(scrollGoal, now);
        graphics.enableScissor(panelLeft + railWidth, top, panelLeft + panelWidth, bottom);
        int y = top + (page == Page.HUD ? 0 : PAGE_TOP) - Math.round(offset);
        for (Row row : rows) {
            row.place(pageLeft, y, pageWidth);
            boolean onScreen = y < bottom && y + row.height > top;
            if (onScreen) {
                try (Painter painter = new Painter(graphics, 0, 0, 1)) {
                    painter.opacity(opacity);
                    row.drawText(painter, pageLeft, y);
                    if (row != rows.getLast()) painter.line(pageLeft, y + row.height, pageWidth, Theme.LINE);
                }
            }
            for (Control control : row.controls) {
                control.limitTo(top, bottom);
                control.setAlpha(opacity);
                if (onScreen) control.render(graphics, mouseX, mouseY, delta);
            }
            y += row.height;
        }
        drawScrollEdges(graphics, top, bottom, opacity, offset);
        graphics.disableScissor();
        drawScrollBar(graphics, opacity, offset);
    }

    /** Rows fade out at an edge while there is more to see past it. */
    private void drawScrollEdges(GuiGraphics graphics, int top, int bottom, float opacity, float offset) {
        float above = Math.clamp(offset / 10, 0, 1);
        float below = Math.clamp((maxScroll() - offset) / 10, 0, 1);
        int clear = Colors.fade(Theme.BASE, 0);
        try (Painter painter = new Painter(graphics, pageLeft - 4, top, 1)) {
            painter.opacity(opacity);
            if (above > 0) painter.gradient(0, 0, pageWidth + 8, 10, Colors.fade(Theme.BASE, above), clear);
            if (below > 0) painter.gradient(0, bottom - top - 16, pageWidth + 8, 16, clear, Colors.fade(Theme.BASE, below));
        }
    }

    private void drawPreview(GuiGraphics graphics, float opacity, long now) {
        int top = panelTop + PAGE_TOP + 6;
        AnchorBoostConfig.Hud style = AnchorBoostClient.config().hud;
        try (Painter painter = new Painter(graphics, pageLeft, top, 1)) {
            painter.opacity(opacity);
            painter.round(0, 0, pageWidth, PREVIEW_HEIGHT, 5, 0xFF7391C0);
            painter.gradient(0, 5, pageWidth, PREVIEW_HEIGHT - 10, 0xFF7391C0, 0xFF5C8450);
            painter.round(0, PREVIEW_HEIGHT - 10, pageWidth, 10, 5, 0xFF5C8450);
            painter.rect(0, PREVIEW_HEIGHT - 10, pageWidth, 5, 0xFF5C8450);
        }
        float hudWidth = HudView.width(style);
        float hudHeight = HudView.height(style);
        float fit = Math.min(1, Math.min((pageWidth - 8) / hudWidth, (PREVIEW_HEIGHT - 4) / hudHeight));
        previewView.draw(graphics, pageLeft + (pageWidth - hudWidth * fit) / 2, top + (PREVIEW_HEIGHT - hudHeight * fit) / 2,
                fit, style, HotbarState.SAMPLE, opacity * (style.enabled ? 1 : 0.35f), now);
    }

    private void drawScrollBar(GuiGraphics graphics, float opacity, float offset) {
        int hidden = maxScroll();
        if (hidden == 0) return;
        int view = panelTop + panelHeight - viewTop();
        float track = view - 12;
        float length = Math.max(18, track * view / (view + hidden));
        try (Painter painter = new Painter(graphics, panelLeft + panelWidth - 6, viewTop() + 4, 1)) {
            painter.opacity(opacity).round(0, (track - length) * offset / hidden, 2.5f, length, 1.25f, Theme.SEGMENT);
        }
    }

    // Scrolling

    private int viewTop() {
        return panelTop + (page == Page.HUD ? PREVIEW_SPACE : 0);
    }

    private int maxScroll() {
        int padding = page == Page.HUD ? 4 : PAGE_TOP + 4;
        return Math.max(0, contentHeight + padding - (panelTop + panelHeight - viewTop()));
    }

    private void scrollBy(float distance) {
        scrollGoal = Math.clamp(scrollGoal + distance, 0, maxScroll());
    }

    @Override
    public boolean mouseScrolled(double x, double y, double horizontal, double vertical) {
        scrollBy((float) -vertical * 28);
        return true;
    }

    /** Brings a control into view when the keyboard moves to it. */
    @Override
    protected void changeFocus(ComponentPath path) {
        super.changeFocus(path);
        if (!(getFocused() instanceof Control control) || control instanceof TabButton) return;
        int margin = 16;
        int above = viewTop() + margin - control.getY();
        int below = control.getBottom() + margin - (panelTop + panelHeight);
        if (above > 0) scrollBy(-above);
        else if (below > 0) scrollBy(below);
    }

    // Input

    void listenFor(KeyButton button) {
        listening = button;
    }

    boolean isListeningFor(KeyButton button) {
        return listening == button;
    }

    private void bind(InputConstants.Key key) {
        if (listening == null) return;
        AnchorBoostKeys.bind(listening.mapping(), key);
        listening = null;
        layoutRows();
    }

    @Override
    public boolean keyPressed(KeyEvent event) {
        if (listening != null) {
            bind(event.isEscape() ? InputConstants.UNKNOWN : InputConstants.getKey(event));
            return true;
        }
        if (AnchorBoostKeys.OPEN_SETTINGS.matches(event)) {
            onClose();
            return true;
        }
        return super.keyPressed(event);
    }

    @Override
    public boolean mouseClicked(MouseButtonEvent event, boolean doubleClick) {
        if (listening != null) {
            // Side and middle buttons make good keys. Left and right clicks are needed to play, so they cancel.
            if (event.button() > InputConstants.MOUSE_BUTTON_RIGHT) {
                bind(InputConstants.Type.MOUSE.getOrCreate(event.button()));
                return true;
            }
            boolean same = listening.isMouseOver(event.x(), event.y());
            listening = null;
            if (same) return true;
        }
        boolean onBar = maxScroll() > 0 && event.button() == InputConstants.MOUSE_BUTTON_LEFT
                && event.x() >= panelLeft + panelWidth - 9 && event.x() < panelLeft + panelWidth
                && event.y() >= viewTop() && event.y() < panelTop + panelHeight;
        if (onBar) {
            draggingBar = true;
            return true;
        }
        return super.mouseClicked(event, doubleClick);
    }

    @Override
    public boolean mouseDragged(MouseButtonEvent event, double dx, double dy) {
        if (!draggingBar) return super.mouseDragged(event, dx, dy);
        int view = panelTop + panelHeight - viewTop();
        scrollBy((float) dy * (view + maxScroll()) / view);
        return true;
    }

    @Override
    public boolean mouseReleased(MouseButtonEvent event) {
        draggingBar = false;
        return super.mouseReleased(event);
    }

    // Lifecycle

    @Override
    public void onClose() {
        minecraft.setScreen(parent);
    }

    @Override
    public void removed() {
        AnchorBoostClient.saveNow();
        Typeface.releaseAll();
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    /** The pages in the side rail. */
    public enum Page {
        ANCHORS("anchors"),
        HOTBAR("hotbar"),
        HUD("hud"),
        KEYS("keys");

        private final String key;

        Page(String key) {
            this.key = key;
        }

        Component title() {
            return Component.translatable("anchorboost.settings." + key);
        }
    }
}
