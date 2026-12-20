import { createHealthApi } from "health-codec/api";
import {
  webXrHapticsDevice,
  connectWebXrHaptics,
  type WebXrHapticSession,
  type WebXrHapticInput,
  type GamepadHapticResult,
} from "health-codec/local/webxr";
declare const session: WebXrHapticSession & {
  end(): Promise<void>;
  requestAnimationFrame(
    callback: (time: number, frame: unknown) => void,
  ): number;
};
declare const inputSource: WebXrHapticInput & {
  gripSpace: { nativeSpaceId: string };
};
const options = {
  session,
  inputSource,
  targetUserId: "participant",
  connectionId: "xr",
};
async function hints() {
  const h = createHealthApi({
    left: webXrHapticsDevice("pulse", { ...options, actuatorIndex: 0 }),
  }).device("left");
  await h.start({});
  const r = await h.command("play", { value: 0.1, duration: 100 });
  if (r.status === "ok") {
    const booleanResult: boolean = r.data.raw;
    void booleanResult;
  }
  const c = h.api.connection();
  const end: () => Promise<void> = c.api.session.end;
  const nativeSpace: string = c.api.inputSource.gripSpace.nativeSpaceId;
  const pulse: boolean = await c.api.actuator.pulse(0, 0);
  void [end, nativeSpace, pulse];
  // @ts-expect-error Pulse result is not a Gamepad effect enum.
  const wrong: GamepadHapticResult = (await c.play({ value: 0, duration: 0 }))
    .raw;
  void wrong;
  // @ts-expect-error Pulse mode cannot silently route an effect request.
  h.command("play", { effect: "dual-rumble" });
  // @ts-expect-error No fabricated sensor getter.
  h.getHeartRate();
  // @ts-expect-error Fixed borrowed source cannot be retargeted at start.
  h.start({ inputSource });
  await h.command("stop");
  await h.disconnect();
  const effect = connectWebXrHaptics("effect", options);
  const e: GamepadHapticResult = (
    await effect.play({
      effect: "trigger-rumble",
      parameters: { leftTrigger: 1, rightTrigger: 0 },
    })
  ).raw;
  const id: string = effect.api.inputSource.gripSpace.nativeSpaceId;
  void [e, id];
  // @ts-expect-error Effect mode does not expose a required pulse method.
  effect.play({ value: 1, duration: 0 });
  // @ts-expect-error Exact pulse actuator index is required.
  webXrHapticsDevice("pulse", options);
  // @ts-expect-error Effect mode never selects a legacy actuator index.
  webXrHapticsDevice("effect", { ...options, actuatorIndex: 0 });
  await effect.close();
}
void hints;
