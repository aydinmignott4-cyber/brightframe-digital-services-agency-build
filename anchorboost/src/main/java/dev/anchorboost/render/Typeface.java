package dev.anchorboost.render;

import com.mojang.blaze3d.platform.NativeImage;
import dev.anchorboost.AnchorBoostClient;
import it.unimi.dsi.fastutil.ints.Int2FloatOpenHashMap;
import it.unimi.dsi.fastutil.ints.Int2ObjectOpenHashMap;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.List;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.font.providers.FreeTypeUtil;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.resources.Identifier;
import org.lwjgl.PointerBuffer;
import org.lwjgl.system.MemoryStack;
import org.lwjgl.system.MemoryUtil;
import org.lwjgl.util.freetype.FT_Bitmap;
import org.lwjgl.util.freetype.FT_Face;
import org.lwjgl.util.freetype.FT_GlyphSlot;
import org.lwjgl.util.freetype.FT_Vector;
import org.lwjgl.util.freetype.FreeType;

/**
 * One weight of Barlow, drawn at exactly the size the screen needs.
 *
 * <p>Minecraft rasterizes a font file once and stretches it, which looks rough at most GUI scales. This
 * rasterizes each letter the first time a size uses it, with the FreeType library the game already
 * ships, so one texture pixel always lands on one screen pixel. Render thread only.
 */
public final class Typeface {
    public static final Typeface MEDIUM = new Typeface("barlow_medium");
    public static final Typeface SEMIBOLD = new Typeface("barlow_semibold");

    /** Height of capitals and digits as a share of the font size. */
    public static final float CAP_HEIGHT = 0.7f;

    /** Letters are placed on quarter pixels, which keeps the spacing even at small sizes. */
    private static final int STEPS = 4;

    /** Sharpens horizontal edges and leaves letter widths alone. In C this is FT_LOAD_TARGET_LIGHT. */
    private static final int LIGHT_HINTING = (FreeType.FT_RENDER_MODE_LIGHT & 15) << 16;

    private final String file;
    private final Int2ObjectOpenHashMap<Sheet> sheets = new Int2ObjectOpenHashMap<>();
    private final Int2FloatOpenHashMap advances = new Int2FloatOpenHashMap();
    private FT_Face face;
    private ByteBuffer fontData;
    private boolean unavailable;

    private Typeface(String file) {
        this.file = file;
        advances.defaultReturnValue(Float.NaN);
    }

    /** Whether every letter can be drawn. If not, callers use Minecraft's font, which covers all scripts. */
    public boolean covers(String text) {
        if (!open()) return false;
        for (int i = 0; i < text.length(); ) {
            int letter = text.codePointAt(i);
            if (FreeType.FT_Get_Char_Index(face, letter) == 0) return false;
            i += Character.charCount(letter);
        }
        return true;
    }

    /** Width in screen pixels at this size. */
    public float width(String text, int size) {
        float width = 0;
        for (int i = 0; i < text.length(); ) {
            int letter = text.codePointAt(i);
            width += advance(letter);
            i += Character.charCount(letter);
        }
        return width * size;
    }

    /** Draws in the current pose, where one unit has to be one screen pixel. */
    void draw(GuiGraphics graphics, String text, int left, int baseline, int size, int color) {
        Sheet sheet = sheets.computeIfAbsent(size, Sheet::new);
        float pen = left;
        for (int i = 0; i < text.length(); ) {
            int letter = text.codePointAt(i);
            int position = Math.round(pen * STEPS);
            Glyph glyph = sheet.glyph(letter, Math.floorMod(position, STEPS));
            if (glyph.width > 0) {
                Page page = glyph.page;
                page.uploadIfChanged();
                graphics.blit(RenderPipelines.GUI_TEXTURED, page.id,
                        Math.floorDiv(position, STEPS) + glyph.left, baseline - glyph.top,
                        glyph.u, glyph.v, glyph.width, glyph.height, page.side, page.side, color);
            }
            pen += advance(letter) * size;
            i += Character.charCount(letter);
        }
    }

    /** Frees the letters drawn so far. Whatever is still on screen comes back on the next frame. */
    public static void releaseAll() {
        MEDIUM.release();
        SEMIBOLD.release();
    }

    private void release() {
        sheets.values().forEach(Sheet::close);
        sheets.clear();
    }

    /** How far the pen moves after a letter, for a font size of 1. */
    private float advance(int letter) {
        float advance = advances.get(letter);
        if (Float.isNaN(advance)) {
            int index = FreeType.FT_Get_Char_Index(face, letter);
            FreeTypeUtil.assertError(FreeType.FT_Load_Glyph(face, index, FreeType.FT_LOAD_NO_SCALE), "Measuring a letter");
            advance = (float) slot().advance().x() / face.units_per_EM();
            advances.put(letter, advance);
        }
        return advance;
    }

    private FT_GlyphSlot slot() {
        FT_GlyphSlot slot = face.glyph();
        if (slot == null) throw new IllegalStateException("FreeType returned no glyph slot");
        return slot;
    }

    private boolean open() {
        if (face != null) return true;
        if (unavailable) return false;
        try (InputStream in = Typeface.class.getResourceAsStream("/assets/anchorboost/font/" + file + ".ttf")) {
            if (in == null) throw new IOException("Missing font " + file);
            byte[] bytes = in.readAllBytes();
            // FreeType keeps reading from this memory for as long as the face is open.
            fontData = MemoryUtil.memAlloc(bytes.length).put(bytes).flip();
            synchronized (FreeTypeUtil.LIBRARY_LOCK) {
                try (MemoryStack stack = MemoryStack.stackPush()) {
                    PointerBuffer pointer = stack.mallocPointer(1);
                    FreeTypeUtil.assertError(
                            FreeType.FT_New_Memory_Face(FreeTypeUtil.getLibrary(), fontData, 0, pointer), "Opening " + file);
                    face = FT_Face.create(pointer.get(0));
                }
            }
            return true;
        } catch (IOException | RuntimeException e) {
            AnchorBoostClient.LOGGER.warn("Could not open {}. Using Minecraft's font instead.", file, e);
            if (fontData != null) MemoryUtil.memFree(fontData);
            fontData = null;
            unavailable = true;
            return false;
        }
    }

    private record Glyph(Page page, int u, int v, int width, int height, int left, int top) {}

    /** All letters drawn at one size. */
    private final class Sheet {
        private final int size;
        private final Int2ObjectOpenHashMap<Glyph> glyphs = new Int2ObjectOpenHashMap<>();
        private final List<Page> pages = new ArrayList<>();

        Sheet(int size) {
            this.size = size;
        }

        Glyph glyph(int letter, int step) {
            int key = letter * STEPS + step;
            Glyph glyph = glyphs.get(key);
            if (glyph == null) {
                glyph = rasterize(letter, step);
                glyphs.put(key, glyph);
            }
            return glyph;
        }

        private Glyph rasterize(int letter, int step) {
            try (MemoryStack stack = MemoryStack.stackPush()) {
                FreeTypeUtil.assertError(FreeType.FT_Set_Pixel_Sizes(face, size, size), "Sizing the font");
                FreeType.FT_Set_Transform(face, null, FT_Vector.malloc(stack).set(step * 64L / STEPS, 0));
                int index = FreeType.FT_Get_Char_Index(face, letter);
                int flags = FreeType.FT_LOAD_RENDER | LIGHT_HINTING;
                FreeTypeUtil.assertError(FreeType.FT_Load_Glyph(face, index, flags), "Drawing a letter");
            }
            FT_GlyphSlot slot = slot();
            FT_Bitmap bitmap = slot.bitmap();
            int width = bitmap.width();
            int height = bitmap.rows();
            if (width == 0 || height == 0) return new Glyph(null, 0, 0, 0, 0, 0, 0);

            int pitch = bitmap.pitch();
            ByteBuffer pixels = bitmap.buffer(pitch * height);
            if (pixels == null) throw new IllegalStateException("FreeType returned an empty letter");
            Page page = pages.isEmpty() ? null : pages.getLast();
            if (page == null || !page.fits(width, height)) {
                page = new Page(file + "_" + size + "_" + pages.size(), Math.max(size * 8, Math.max(width, height) + 2));
                pages.add(page);
            }
            return page.add(pixels, pitch, width, height, slot.bitmap_left(), slot.bitmap_top());
        }

        void close() {
            pages.forEach(Page::close);
        }
    }

    /** One texture that letters are packed into, row by row. */
    private static final class Page {
        final Identifier id;
        final int side;
        private final DynamicTexture texture;
        private final NativeImage image;
        private int x = 1;
        private int y = 1;
        private int rowHeight;
        private boolean changed;

        Page(String name, int side) {
            this.id = AnchorBoostClient.id("generated/" + name);
            this.side = side;
            this.texture = new DynamicTexture(id::toString, side, side, true);
            this.image = texture.getPixels();
            Minecraft.getInstance().getTextureManager().register(id, texture);
        }

        boolean fits(int width, int height) {
            boolean here = x + width < side && y + height < side;
            boolean nextRow = y + rowHeight + 1 + height < side && width + 1 < side;
            return here || nextRow;
        }

        Glyph add(ByteBuffer pixels, int pitch, int width, int height, int left, int top) {
            if (x + width >= side) {
                x = 1;
                y += rowHeight + 1;
                rowHeight = 0;
            }
            for (int row = 0; row < height; row++) {
                for (int column = 0; column < width; column++) {
                    int coverage = pixels.get(row * pitch + column) & 0xFF;
                    image.setPixel(x + column, y + row, coverage << 24 | 0xFFFFFF);
                }
            }
            changed = true;
            Glyph glyph = new Glyph(this, x, y, width, height, left, top);
            x += width + 1;
            rowHeight = Math.max(rowHeight, height);
            return glyph;
        }

        void uploadIfChanged() {
            if (changed) {
                changed = false;
                texture.upload();
            }
        }

        void close() {
            Minecraft.getInstance().getTextureManager().release(id);
        }
    }
}
