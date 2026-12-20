import { createHealthApi } from "health-codec/api";
import {
  webVibrationDevice,
  connectWebVibration,
  type WebVibrationEnvironment,
  type WebVibrationNavigator,
  type WebVibrationPattern,
} from "health-codec/local/web-vibration";
declare const environment: WebVibrationEnvironment<
  WebVibrationNavigator & { readonly userAgent: string; customNative(): void }
>;
const options = {
  targetUserId: "participant",
  connectionId: "vibration",
  environment,
};
async function hints() {
  const h = createHealthApi({ phone: webVibrationDevice(options) }).device(
    "phone",
  );
  await h.start({});
  const r = await h.command("play", { pattern: [10, 20, 30] });
  if (r.status === "ok") {
    const native: boolean = r.data.raw;
    const requested: WebVibrationPattern | undefined = r.data.request?.pattern;
    void [native, requested];
  }
  const p = await h.getProfile();
  if (p.status === "ok") {
    const hardware: "unknown" = p.data.profile.capabilities.hardwareAvailable;
    const original: string = p.raw.userAgent;
    void [hardware, original];
  }
  const c = h.api.connection();
  c.api.navigator.customNative();
  const agent: string = c.api.navigator.userAgent;
  const original: boolean = c.api.navigator.vibrate(0);
  const close = await c.close();
  const reset: boolean | "not-needed" | "failed" | "deadline" = close.reset;
  void [agent, original, reset];
  // @ts-expect-error Request has no amplitude channel.
  h.command("play", { pattern: 10, amplitude: 0.5 });
  // @ts-expect-error Gamepad effects are not vibration patterns.
  h.command("play", { effect: "dual-rumble" });
  // @ts-expect-error Native boolean is not an effect completion enum.
  const wrong: "complete" = (await c.play({ pattern: 0 })).raw;
  void wrong;
  // @ts-expect-error No invented sensor.
  h.getHeartRate();
  // @ts-expect-error Setup cannot replace its selected environment.
  h.start({ environment });
  await h.command("stop");
  await h.disconnect();
  const direct = connectWebVibration(options);
  await direct.stop();
  await direct.close();
  const defaults = webVibrationDevice({
    targetUserId: "p",
    connectionId: "default",
  });
  const n: Navigator = defaults.api.connection().api.navigator;
  void n;
}
void hints;
