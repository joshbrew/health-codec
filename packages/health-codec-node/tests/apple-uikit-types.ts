import { createHealthApi } from "health-codec/api";
import {
  connectUIKitFeedback,
  uikitFeedbackDevice,
  createWebKitUIKitFeedbackBridge,
  type UIKitFeedbackBridge,
  type UIKitFeedbackCue,
} from "health-codec/local/apple-uikit";
declare const bridge: UIKitFeedbackBridge & { nativeExtension(): string };
async function hints() {
  const webkit: UIKitFeedbackBridge = createWebKitUIKitFeedbackBridge(window);
  void webkit;
  const d = createHealthApi({
    feedback: uikitFeedbackDevice({ bridge }),
  }).device("feedback");
  await d.start({});
  await d.command("prepare", { kind: "impact", style: "soft" });
  const r = await d.command("play", {
    kind: "impact",
    style: "light",
    intensity: 0,
    at: { x: 1, y: 2 },
  });
  if (r.status === "ok") {
    const accepted: true = r.data.accepted;
    const count: number = r.data.generators;
    void [accepted, count];
  }
  const p = await d.getProfile();
  if (p.status === "ok") {
    const stop: false = p.data.profile.capabilities.physicalStop;
    const known: "unknown" = p.data.profile.capabilities.physicalOutput;
    void [stop, known];
  }
  const native: string = d.api.connection().api.bridge.nativeExtension();
  void native;
  const c = await connectUIKitFeedback({ bridge });
  const state = await c.snapshot();
  const keys: readonly string[] = state.generatorKeys;
  void keys;
  await c.play({ kind: "canvas", event: "pathCompleted", at: { x: 0, y: 0 } });
  await c.release({ kind: "canvas" });
  const close = await c.close();
  if (typeof close.native === "object") {
    const unsupported: "unsupported" = close.native.outputStop;
    void unsupported;
  }
  // @ts-expect-error UIKit supplies no physical stop operation.
  d.command("stop");
  // @ts-expect-error No stop alias on the connection.
  c.stop();
  // @ts-expect-error Canvas feedback requires native view coordinates.
  c.play({ kind: "canvas", event: "alignment" });
  // @ts-expect-error Notification names retain native meaning.
  c.play({ kind: "notification", type: "danger" });
  // @ts-expect-error Intensity applies to impact,not selection.
  const invalid: UIKitFeedbackCue = { kind: "selection", intensity: 1 };
  void invalid;
  await d.disconnect();
}
void hints;
