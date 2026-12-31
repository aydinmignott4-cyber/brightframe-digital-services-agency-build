package dev.anchorboost.gametest;

import dev.anchorboost.gametest.mixin.ConnectionAccess;
import io.netty.channel.Channel;
import io.netty.channel.ChannelHandlerContext;
import io.netty.channel.ChannelInboundHandlerAdapter;
import java.util.ArrayDeque;
import java.util.Queue;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import org.jspecify.annotations.Nullable;

/** Holds back everything the server sends for a few ticks, the way a far away server does. */
public final class SlowConnection extends ChannelInboundHandlerAdapter implements AutoCloseable {
    private static final String NAME = "anchorboost_lag";
    private static volatile @Nullable SlowConnection current;

    static {
        ClientTickEvents.START_CLIENT_TICK.register(client -> {
            SlowConnection slow = current;
            if (slow != null) slow.release(++slow.tick);
        });
    }

    private record Held(long due, ChannelHandlerContext context, Object packet) {}

    private final Game game;
    private final int delay;
    private final Channel channel;
    private final Queue<Held> held = new ArrayDeque<>();
    private volatile long tick;

    SlowConnection(Game game, int delayInTicks) {
        this.game = game;
        this.delay = delayInTicks;
        this.channel = game.onClient(client -> ((ConnectionAccess) client.getConnection().getConnection()).anchorboost$channel());
        channel.pipeline().addBefore("packet_handler", NAME, this);
        current = this;
    }

    /** Whether the test framework should stop waiting for packets to arrive. */
    public static boolean active() {
        return current != null;
    }

    @Override
    public void channelRead(ChannelHandlerContext context, Object packet) {
        synchronized (held) {
            held.add(new Held(tick + delay, context, packet));
        }
    }

    private void release(long now) {
        synchronized (held) {
            while (!held.isEmpty() && held.peek().due <= now) {
                Held next = held.remove();
                next.context.executor().execute(() -> next.context.fireChannelRead(next.packet));
            }
        }
    }

    @Override
    public void close() {
        game.waitTicks(delay + 1);
        channel.eventLoop().submit(() -> channel.pipeline().remove(NAME)).syncUninterruptibly();
        release(Long.MAX_VALUE);
        current = null;
        game.waitTicks(2);
    }
}
