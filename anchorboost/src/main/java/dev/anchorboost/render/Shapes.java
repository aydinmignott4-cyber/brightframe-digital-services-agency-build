package dev.anchorboost.render;

import com.mojang.blaze3d.platform.NativeImage;
import dev.anchorboost.AnchorBoostClient;
import it.unimi.dsi.fastutil.ints.Int2ObjectOpenHashMap;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.resources.Identifier;

/**
 * Smooth-edged shapes, drawn once for each size in screen pixels. Rounded corners are quarters of a disc.
 * Plain textures work the same with Sodium, Iris, and shader packs, unlike a custom shader.
 */
final class Shapes {
    private static final Int2ObjectOpenHashMap<Identifier> DISCS = new Int2ObjectOpenHashMap<>();
    private static final Int2ObjectOpenHashMap<Identifier> MARKS = new Int2ObjectOpenHashMap<>();

    private Shapes() {}

    /** A white disc in a square texture of twice this radius. */
    static Identifier disc(int radius) {
        Identifier known = DISCS.get(radius);
        if (known != null) return known;
        Identifier created = create("disc_" + radius, radius * 2, Shapes::insideDisc);
        DISCS.put(radius, created);
        return created;
    }

    /** The AnchorBoost mark: an anchor's four charges around its core. */
    static Identifier mark(int side) {
        Identifier known = MARKS.get(side);
        if (known != null) return known;
        Identifier created = create("mark_" + side, side, Shapes::insideMark);
        MARKS.put(side, created);
        return created;
    }

    private static boolean insideDisc(double x, double y) {
        return x * x + y * y <= 1;
    }

    private static boolean insideMark(double x, double y) {
        double distance = Math.hypot(x, y);
        if (distance <= 0.32) return true;
        boolean ring = distance >= 0.66 && distance <= 1;
        boolean gap = Math.abs(Math.abs(x) - Math.abs(y)) < 0.24;
        return ring && !gap;
    }

    private interface Shape {
        /** Coordinates run from -1 to 1 across the texture. */
        boolean contains(double x, double y);
    }

    private static Identifier create(String name, int side, Shape shape) {
        Identifier id = AnchorBoostClient.id("generated/" + name);
        DynamicTexture texture = new DynamicTexture(id::toString, side, side, true);
        NativeImage image = texture.getPixels();
        int samples = 6;
        for (int y = 0; y < side; y++) {
            for (int x = 0; x < side; x++) {
                int hits = 0;
                for (int i = 0; i < samples * samples; i++) {
                    double sampleX = x + (i % samples + 0.5) / samples;
                    double sampleY = y + (i / samples + 0.5) / samples;
                    if (shape.contains(sampleX * 2 / side - 1, sampleY * 2 / side - 1)) hits++;
                }
                image.setPixel(x, y, Math.round(hits * 255f / (samples * samples)) << 24 | 0xFFFFFF);
            }
        }
        texture.upload();
        Minecraft.getInstance().getTextureManager().register(id, texture);
        return id;
    }
}
