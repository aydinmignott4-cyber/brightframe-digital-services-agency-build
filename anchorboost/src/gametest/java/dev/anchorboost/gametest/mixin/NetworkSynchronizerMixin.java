package dev.anchorboost.gametest.mixin;

import dev.anchorboost.gametest.SlowConnection;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.Condition;
import net.fabricmc.fabric.impl.client.gametest.threading.NetworkSynchronizer;
import net.minecraft.util.thread.BlockableEventLoop;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.Redirect;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Fabric's test framework waits up to 10 seconds to be told that packets arrived, and fails the run if nobody
 * does. On a busy machine that message can come just before it starts waiting, so look again every few
 * milliseconds instead.
 */
@Mixin(value = NetworkSynchronizer.class, remap = false)
abstract class NetworkSynchronizerMixin {
    @Redirect(method = "waitForPacketHandlers", require = 0,
            at = @At(value = "INVOKE", target = "Ljava/util/concurrent/locks/Condition;await(JLjava/util/concurrent/TimeUnit;)Z"))
    private boolean anchorboost$lookAgainSoon(Condition packetsArrived, long time, TimeUnit unit) throws InterruptedException {
        packetsArrived.await(5, TimeUnit.MILLISECONDS);
        return true;
    }

    /** The framework normally hides all lag. Let the game carry on while a test is adding some on purpose. */
    @Inject(method = "waitForPacketHandlers", at = @At("HEAD"), cancellable = true)
    private void anchorboost$allowLag(BlockableEventLoop<?> thread, CallbackInfo info) {
        if ((Object) this == NetworkSynchronizer.CLIENTBOUND && SlowConnection.active()) info.cancel();
    }
}
