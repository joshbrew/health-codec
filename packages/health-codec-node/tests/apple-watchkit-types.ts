import { createHealthApi } from "health-codec/api";
import {
  watchKitFeedbackDevice,
  connectWatchKitFeedback,
  createWebKitWatchKitFeedbackBridge,
  type WatchKitFeedbackBridge,
  type WatchKitHapticType,
} from "health-codec/local/apple-watchkit";
declare const bridge: WatchKitFeedbackBridge & { nativeExtension(): string };
async function hints() {
  const phone: WatchKitFeedbackBridge =
    createWebKitWatchKitFeedbackBridge(window);
  void phone;
  const d = createHealthApi({
    watch: watchKitFeedbackDevice({ bridge }),
  }).device("watch");
  await d.start({});
  const r = await d.command("play", { type: "underwaterDepthCriticalPrompt" });
  if (r.status === "ok") {
    const type: WatchKitHapticType = r.data.type;
    const active: boolean = r.data.state.heartRateCollectionActive;
    const epoch: number = r.data.nativeTimeMs;
    void [type, active, epoch];
  }
  const p = await d.getProfile();
  if (p.status === "ok") {
    const stop: false = p.data.profile.capabilities.physicalStop;
    const unknown: "unknown" = p.data.profile.capabilities.physicalOutput;
    void [stop, unknown];
  }
  const c = await connectWatchKitFeedback({ bridge });
  const native: string = c.api.bridge.nativeExtension();
  const s = await c.snapshot();
  const monotonic: number = s.uptimeMs;
  const last: number | undefined = s.lastCueUptimeMs;
  void [native, monotonic, last];
  await c.play({ type: "stop" });
  const closed = await c.close();
  if (typeof closed.native === "object") {
    const stop: "unsupported" = closed.native.outputStop;
    void stop;
  }
  // @ts-expect-error Named stop cue does not create a cancellation method.
  d.command("stop");
  // @ts-expect-error No stop alias on the connection.
  c.stop();
  // @ts-expect-error Native cue names retain exact casing.
  c.play({ type: "CLICK" });
  // @ts-expect-error WatchKit does not provide arbitrary cue intensity.
  c.play({ type: "click", intensity: 0.5 });
  // @ts-expect-error Host-owned heart-rate policy cannot be set by a cue request.
  c.play({ type: "click", allowHeartRateInterruption: true });
  await d.disconnect();
}
void hints;
