package dev.anchorboost.gui;

import dev.anchorboost.gui.widget.Control;
import dev.anchorboost.gui.widget.PushButton;
import dev.anchorboost.render.Painter;
import dev.anchorboost.render.Theme;
import dev.anchorboost.render.Typeface;
import java.util.List;
import java.util.function.Supplier;
import java.util.stream.IntStream;

/** One setting: its name and an explanation on the left, its controls on the right. */
final class Row {
    private static final float LABEL_SIZE = 10;
    private static final float NOTE_SIZE = 8;
    private static final float LABEL_HEIGHT = 11.5f;
    private static final float NOTE_LINE = 10;
    private static final int PADDING = 10;
    private static final int GAP = 14;
    private static final int STACK_GAP = 7;
    private static final int BUTTON_GAP = 6;
    /** Text narrower than this is hard to read, so the controls move below it. */
    private static final int MIN_TEXT_WIDTH = 78;

    final List<Control> controls;
    private final String label;
    private final Supplier<String> note;
    private final int noteColor;
    /** Buttons go next to each other. Anything else goes below the last one. */
    private final boolean sideBySide;

    private List<String> noteLines = List.of();
    private boolean stacked;
    private float textHeight;
    int height;

    Row(String label, Supplier<String> note, int noteColor, List<Control> controls) {
        this.label = label;
        this.note = note;
        this.noteColor = noteColor;
        this.controls = controls;
        this.sideBySide = controls.stream().allMatch(PushButton.class::isInstance);
    }

    void layout(int width) {
        int controlsHeight = controlsHeight();
        float beside = width - controlsWidth() - GAP;
        stacked = beside < Math.max(MIN_TEXT_WIDTH, Painter.measure(Typeface.MEDIUM, LABEL_SIZE, label));
        String text = note.get();
        noteLines = text.isEmpty() ? List.of() : Painter.wrap(Typeface.MEDIUM, NOTE_SIZE, text, stacked ? width : beside);
        textHeight = LABEL_HEIGHT + (noteLines.isEmpty() ? 0 : 2 + NOTE_LINE * noteLines.size());
        float content = stacked ? textHeight + STACK_GAP + controlsHeight : Math.max(textHeight, controlsHeight);
        height = Math.round(content) + PADDING * 2;
    }

    /** Moves the controls to where this row is now. */
    void place(int left, int top, int width) {
        int x = stacked ? left : left + width - controlsWidth();
        int y = top + (stacked ? PADDING + Math.round(textHeight) + STACK_GAP : (height - controlsHeight()) / 2);
        for (Control control : controls) {
            if (sideBySide) {
                control.setPosition(x, y);
                x += control.getWidth() + BUTTON_GAP;
            } else {
                control.setPosition(stacked ? left : left + width - control.getWidth(), y);
                y += control.getHeight() + STACK_GAP;
            }
        }
    }

    void drawText(Painter painter, float left, float top) {
        float y = top + (stacked ? PADDING : (height - textHeight) / 2);
        painter.text(Typeface.MEDIUM, LABEL_SIZE, label, left, y + 9.5f, Theme.TEXT);
        float baseline = y + LABEL_HEIGHT + 10;
        for (String line : noteLines) {
            painter.text(Typeface.MEDIUM, NOTE_SIZE, line, left, baseline, noteColor);
            baseline += NOTE_LINE;
        }
    }

    private int controlsWidth() {
        IntStream widths = controls.stream().mapToInt(Control::getWidth);
        return sideBySide ? widths.sum() + BUTTON_GAP * (controls.size() - 1) : widths.max().orElse(0);
    }

    private int controlsHeight() {
        IntStream heights = controls.stream().mapToInt(Control::getHeight);
        return sideBySide ? heights.max().orElse(0) : heights.sum() + STACK_GAP * (controls.size() - 1);
    }
}
