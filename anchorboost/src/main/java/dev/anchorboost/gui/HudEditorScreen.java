package dev.anchorboost.gui;

import com.mojang.blaze3d.platform.InputConstants;
import com.mojang.blaze3d.platform.cursor.CursorTypes;
import dev.anchorboost.AnchorBoostClient;
import dev.anchorboost.config.AnchorBoostConfig;
import dev.anchorboost.gui.widget.PushButton;
import dev.anchorboost.hotbar.HotbarState;
import dev.anchorboost.hud.HudPlacement;
import dev.anchorboost.hud.HudSpot;
import dev.anchorboost.hud.HudView;
import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import dev.anchorboost.render.Typeface;
import dev.anchorboost.util.Colors;
import dev.anchorboost.util.Smooth;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.client.resources.language.I18n;
import net.minecraft.network.chat.Component;
import net.minecraft.util.Util;
import org.jspecify.annotations.Nullable;

/** Moves and resizes the HUD right on the game screen. */
public final class HudEditorScreen extends Screen {
    private static final float SNAP_DISTANCE = 5;
    private static final float MARGIN = 2;
    private static final int RESIZE_STEP = 5;
    private static final int BAR_HEIGHT = 54;

    private final @Nullable Screen parent;
    private final AnchorBoostConfig.Hud style = AnchorBoostClient.config().hud;
    private final HudView view = new HudView();
    private final Smooth barShown = new Smooth(1, 30);
    private final Smooth outline = new Smooth(0, 30);

    private PushButton reset;
    private PushButton done;
    private int barLeft;
    private int barTop;
    private int barWidth;
    private boolean dragging;
    private double grabX;
    private double grabY;
    /** Where the HUD just snapped to, or not a number. */
    private float guideX = Float.NaN;
    private float guideY = Float.NaN;

    public HudEditorScreen(@Nullable Screen parent) {
        super(Component.translatable("anchorboost.editor.title"));
        this.parent = parent;
    }

    @Override
    protected void init() {
        reset = addRenderableWidget(new PushButton(Component.translatable("anchorboost.editor.reset"), false, this::reset));
        done = addRenderableWidget(new PushButton(Component.translatable("anchorboost.editor.done"), true, this::onClose));
        barWidth = (int) Math.ceil(Painter.measure(Typeface.MEDIUM, 10, hint())) + 28;
        barLeft = (width - barWidth) / 2;
        barTop = height / 3 - BAR_HEIGHT / 2;
        int buttons = reset.getWidth() + 6 + done.getWidth();
        reset.setPosition((width - buttons) / 2, barTop + BAR_HEIGHT - 27);
        done.setPosition(reset.getRight() + 6, reset.getY());
    }

    private static String hint() {
        return I18n.get("anchorboost.editor.hint");
    }

    private void reset() {
        style.placement = HudPlacement.DEFAULT;
        style.scale = 100;
        AnchorBoostClient.configChanged();
    }

    private HudSpot spot() {
        return HudSpot.find(style, minecraft.options, width, height);
    }

    private boolean overHud(double x, double y) {
        HudSpot spot = spot();
        return x >= spot.left() && x < spot.left() + HudView.width(style)
                && y >= spot.top() && y < spot.top() + HudView.height(style);
    }

    // Drawing

    @Override
    public void renderBackground(GuiGraphics graphics, int mouseX, int mouseY, float delta) {
        if (minecraft.level == null) renderPanorama(graphics, delta);
        graphics.fill(0, 0, width, height, 0x59060810);
        minecraft.gui.renderDeferredSubtitles();
    }

    @Override
    public void render(GuiGraphics graphics, int mouseX, int mouseY, float delta) {
        long now = Util.getMillis();
        boolean pointed = dragging || overHud(mouseX, mouseY) && !overBar(mouseX, mouseY);
        HudSpot spot = spot();
        view.draw(graphics, spot.left(), spot.top(), 1, style, HotbarState.SAMPLE, 1, now);
        try (Painter painter = new Painter(graphics, 0, 0, 1)) {
            float strength = outline.toward(pointed ? 1 : 0.45f, now);
            painter.frame(spot.left() - 2, spot.top() - 2, HudView.width(style) + 4, HudView.height(style) + 4,
                    Colors.fade(Theme.CYAN, strength));
            if (dragging && !Float.isNaN(guideX)) painter.rect(guideX, 0, 0.5f, height, Colors.fade(Theme.CYAN, 0.6f));
            if (dragging && !Float.isNaN(guideY)) painter.rect(0, guideY, width, 0.5f, Colors.fade(Theme.CYAN, 0.6f));
        }
        if (pointed) graphics.requestCursor(CursorTypes.RESIZE_ALL);

        // The bar steps aside while dragging, so it never covers the spot you're aiming for.
        float bar = barShown.toward(dragging ? 0 : 1, now);
        reset.visible = done.visible = bar > 0.05f;
        if (!done.visible) return;
        graphics.nextStratum();
        try (Painter painter = new Painter(graphics, barLeft, barTop, 1)) {
            painter.opacity(bar);
            painter.round(0, 0, barWidth, BAR_HEIGHT, 7, Theme.BASE);
            painter.centeredText(Typeface.MEDIUM, 10, hint(), barWidth / 2f, painter.middle(14, 10), Theme.TEXT);
        }
        reset.setAlpha(bar);
        done.setAlpha(bar);
        super.render(graphics, mouseX, mouseY, delta);
    }

    private boolean overBar(double x, double y) {
        return x >= barLeft && x < barLeft + barWidth && y >= barTop && y < barTop + BAR_HEIGHT;
    }

    // Input

    @Override
    public boolean mouseClicked(MouseButtonEvent event, boolean doubleClick) {
        if (overBar(event.x(), event.y())) return super.mouseClicked(event, doubleClick);
        if (event.button() != InputConstants.MOUSE_BUTTON_LEFT || !overHud(event.x(), event.y())) return false;
        HudSpot spot = spot();
        dragging = true;
        grabX = event.x() - spot.left();
        grabY = event.y() - spot.top();
        return true;
    }

    @Override
    public boolean mouseDragged(MouseButtonEvent event, double dx, double dy) {
        if (!dragging) return super.mouseDragged(event, dx, dy);
        float left = (float) (event.x() - grabX);
        float top = (float) (event.y() - grabY);
        guideX = Float.NaN;
        guideY = Float.NaN;
        if (!event.hasShiftDown()) {
            left = snapX(left);
            top = snapY(top);
        }
        moveTo(left, top);
        return true;
    }

    @Override
    public boolean mouseReleased(MouseButtonEvent event) {
        dragging = false;
        return super.mouseReleased(event);
    }

    @Override
    public boolean mouseScrolled(double x, double y, double horizontal, double vertical) {
        if (vertical == 0) return false;
        int next = Math.clamp(style.scale + (vertical > 0 ? RESIZE_STEP : -RESIZE_STEP),
                AnchorBoostConfig.MIN_SCALE, AnchorBoostConfig.MAX_SCALE);
        if (next == style.scale) return true;
        HudSpot spot = spot();
        float centerX = spot.left() + HudView.width(style) / 2;
        float centerY = spot.top() + HudView.height(style) / 2;
        style.scale = next;
        if (style.placement.equals(HudPlacement.DEFAULT)) AnchorBoostClient.configChanged();
        else moveTo(centerX - HudView.width(style) / 2, centerY - HudView.height(style) / 2);
        return true;
    }

    @Override
    public boolean keyPressed(KeyEvent event) {
        int step = event.hasShiftDown() ? 10 : 1;
        int dx = event.isLeft() ? -step : event.isRight() ? step : 0;
        int dy = event.isUp() ? -step : event.isDown() ? step : 0;
        if (dx == 0 && dy == 0) return super.keyPressed(event);
        HudSpot spot = spot();
        moveTo(spot.left() + dx, spot.top() + dy);
        return true;
    }

    private void moveTo(float left, float top) {
        style.placement = HudPlacement.at(left, top, width, height, HudView.width(style), HudView.height(style));
        AnchorBoostClient.configChanged();
    }

    private float snapX(float left) {
        float hudWidth = HudView.width(style);
        float center = width / 2f;
        float beside = HudPlacement.DEFAULT.dx();
        float[][] stops = {
            {center - hudWidth / 2, center},
            {MARGIN, MARGIN},
            {width - hudWidth - MARGIN, width - MARGIN},
            {center + beside, center + beside},
            {center - beside - hudWidth, center - beside}
        };
        for (float[] stop : stops) {
            if (Math.abs(left - stop[0]) <= SNAP_DISTANCE) {
                guideX = stop[1];
                return stop[0];
            }
        }
        return left;
    }

    private float snapY(float top) {
        float hudHeight = HudView.height(style);
        float[][] stops = {
            {(height - hudHeight) / 2, height / 2f},
            {MARGIN, MARGIN},
            {height - hudHeight - MARGIN, height - MARGIN}
        };
        for (float[] stop : stops) {
            if (Math.abs(top - stop[0]) <= SNAP_DISTANCE) {
                guideY = stop[1];
                return stop[0];
            }
        }
        return top;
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
}
