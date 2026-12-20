import { createHealthApi } from "health-codec/api";
import {
  connectAppKitFeedback,
  appKitFeedbackDevice,
  createWebKitAppKitFeedbackBridge,
  type AppKitFeedbackBridge,
  type AppKitPerformanceTime,
} from "health-codec/local/apple-appkit";
declare const bridge: AppKitFeedbackBridge & { nativeExtension(): string };
async function hints() {
  const host: AppKitFeedbackBridge = createWebKitAppKitFeedbackBridge(window);
  void host;
  const d = createHealthApi({ mac: appKitFeedbackDevice({ bridge }) }).device(
    "mac",
  );
  await d.start({});
  const r = await d.command("play", {
    pattern: "alignment",
    performanceTime: "drawCompleted",
  });
  if (r.status === "ok") {
    const time: AppKitPerformanceTime = r.data.performanceTime;
    const auth: true = r.data.userActionAuthorized;
    void [time, auth];
  }
  const p = await d.getProfile();
  if (p.status === "ok") {
    const stop: false = p.data.profile.capabilities.physicalStop;
    const filter: true = p.data.profile.capabilities.nativeAlignmentFilter;
    void [stop, filter];
  }
  const c = await connectAppKitFeedback({ bridge });
  const native: string = c.api.bridge.nativeExtension();
  const state = await c.snapshot();
  const allocated: boolean = state.alignmentFilterAllocated;
  void [native, allocated];
  const closed = await c.close();
  if (typeof closed.native === "object") {
    const noStop: "unsupported" = closed.native.outputStop;
    void noStop;
  }
  // @ts-expect-error Timing is required;no implicit scheduling mode.
  c.play({ pattern: "generic" });
  // @ts-expect-error AppKit is not a duration/intensity vibrator.
  c.play({ pattern: "generic", performanceTime: "now", intensity: 1 });
  // @ts-expect-error No physical stop operation exists.
  d.command("stop");
  // @ts-expect-error Native filters stay in the Swift event loop,not JSON getters.
  c.getAlignmentFilter();
  await d.disconnect();
}
void hints;
