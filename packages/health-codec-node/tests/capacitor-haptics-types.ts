import { createHealthApi } from "health-codec/api";
import {
  capacitorHapticsDevice,
  connectCapacitorHaptics,
  type CapacitorHapticsPlugin,
} from "health-codec/local/capacitor-haptics";
declare const plugin: CapacitorHapticsPlugin & { nativeExtra(): string };
async function hints() {
  const h = createHealthApi({
    phone: capacitorHapticsDevice({
      plugin,
      platform: "ios",
      targetUserId: "p",
      connectionId: "feedback",
    }),
  }).device("phone");
  await h.start({});
  const r = await h.command("play", {
    kind: "impact",
    options: { style: "LIGHT" },
  });
  if (r.status === "ok") {
    const operation: "impact" | "notification" | "vibrate" = r.data.operation;
    const resolved: "resolved" = r.data.outcome;
    void [operation, resolved];
  }
  const p = await h.getProfile();
  if (p.status === "ok") {
    const stop: false = p.data.profile.capabilities.physicalStop;
    const raw: string = p.raw.nativeExtra();
    void [stop, raw];
  }
  const c = h.api.connection();
  const native: string = c.api.plugin.nativeExtra();
  const receipt = await c.play({ kind: "impact" });
  const op: "impact" = receipt.operation;
  void [native, op];
  await c.selectionStart();
  await c.selectionChanged();
  await c.selectionEnd();
  // @ts-expect-error There is no physical stop in the native plugin.
  h.command("stop");
  // @ts-expect-error Selection end is not a stop alias on the owner.
  c.stop();
  // @ts-expect-error Native styles remain exact uppercase values.
  h.command("play", { kind: "impact", options: { style: "light" } });
  // @ts-expect-error No fabricated physiological getter.
  h.getHeartRate();
  // @ts-expect-error Setup cannot replace limits or ownership labels.
  h.start({ maxDurationMs: 1 });
  await h.disconnect();
  const direct = await connectCapacitorHaptics({
    loadPlugin: async () => ({ Haptics: plugin }),
    targetUserId: "p",
    connectionId: "lazy",
  });
  const extra: string = direct.api.plugin.nativeExtra();
  void extra;
  await direct.close();
}
void hints;
capacitorHapticsDevice({
  targetUserId: "p",
  connectionId: "invalid-provider",
  // @ts-expect-error Lazy providers return a module box,not the thenable Capacitor proxy.
  loadPlugin: async () => plugin,
});
