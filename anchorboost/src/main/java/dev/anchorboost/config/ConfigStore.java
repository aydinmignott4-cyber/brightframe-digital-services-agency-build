package dev.anchorboost.config;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonParseException;
import java.io.IOException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.concurrent.Executor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Loads the config and saves it on its own shortly after the last change.
 *
 * <p>Dragging a slider changes a value many times a second, so writes wait until the player pauses.
 * The file is written off the game thread, to a temporary file first, so a crash can't leave half a
 * config behind.
 */
public final class ConfigStore {
    /** How long to wait after the last change before writing. */
    static final long SAVE_DELAY_MS = 400;

    private static final Logger LOGGER = LoggerFactory.getLogger("AnchorBoost");
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().disableHtmlEscaping().create();

    public enum SaveState {
        IDLE,
        PENDING,
        SAVED,
        FAILED
    }

    private final Path file;
    private final Executor writer;
    private final Object writeLock = new Object();
    private AnchorBoostConfig config = new AnchorBoostConfig();
    private boolean dirty;
    private long changedAt;
    private String latest;
    private volatile SaveState state = SaveState.IDLE;

    public ConfigStore(Path file, Executor writer) {
        this.file = file;
        this.writer = writer;
    }

    public AnchorBoostConfig config() {
        return config;
    }

    public SaveState state() {
        return state;
    }

    public void load() {
        if (!Files.exists(file)) {
            config = new AnchorBoostConfig();
            return;
        }
        try {
            AnchorBoostConfig loaded = GSON.fromJson(Files.readString(file), AnchorBoostConfig.class);
            config = (loaded == null ? new AnchorBoostConfig() : loaded).normalize();
        } catch (IOException | JsonParseException e) {
            LOGGER.warn("Could not read {}. Using default settings.", file, e);
            keepBrokenCopy();
            config = new AnchorBoostConfig();
        }
    }

    /** Call after changing any setting. */
    public void changed(long nowMs) {
        dirty = true;
        changedAt = nowMs;
        state = SaveState.PENDING;
    }

    /** Call once per client tick. */
    public void tick(long nowMs) {
        if (dirty && nowMs - changedAt >= SAVE_DELAY_MS) {
            dirty = false;
            String json = snapshot();
            writer.execute(() -> write(json));
        }
    }

    /** Writes anything still pending before returning. Used when a menu closes or the game exits. */
    public void flush() {
        if (dirty) {
            dirty = false;
            write(snapshot());
        }
    }

    private String snapshot() {
        String json = GSON.toJson(config.normalize());
        synchronized (writeLock) {
            latest = json;
        }
        return json;
    }

    private void write(String json) {
        synchronized (writeLock) {
            // A newer snapshot is already on its way or written, so this one is stale.
            if (!json.equals(latest)) return;
            try {
                Files.createDirectories(file.getParent());
                Path temp = file.resolveSibling(file.getFileName() + ".tmp");
                Files.writeString(temp, json);
                try {
                    Files.move(temp, file, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
                } catch (AtomicMoveNotSupportedException e) {
                    Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING);
                }
                state = SaveState.SAVED;
            } catch (IOException e) {
                LOGGER.error("Could not save settings to {}", file, e);
                state = SaveState.FAILED;
            }
        }
    }

    private void keepBrokenCopy() {
        try {
            Files.copy(file, file.resolveSibling(file.getFileName() + ".broken"), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            LOGGER.warn("Could not keep a copy of the unreadable settings file", e);
        }
    }
}
