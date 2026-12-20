import { createHealthApi } from "health-codec/api";
import {
  gamepadHapticsDevice,
  connectGamepadHaptics,
  type GamepadEnvironment,
  type GamepadHapticResult,
  type HapticGamepad,
} from "health-codec/local/gamepad";
declare const environment: GamepadEnvironment;
const options = {
  index: 0,
  expectedId: "controller",
  targetUserId: "participant",
  connectionId: "feedback",
  environment,
};
async function hints() {
  const h = createHealthApi({ feedback: gamepadHapticsDevice(options) }).device(
    "feedback",
  );
  await h.start({});
  const r = await h.command("play", {
    effect: "trigger-rumble",
    parameters: {
      duration: 50,
      leftTrigger: 0.1,
      rightTrigger: 0,
      strongMagnitude: 0,
      weakMagnitude: 0,
    },
  });
  if (r.status === "ok") {
    const native: GamepadHapticResult = r.data.raw;
    const user: string = r.data.source.targetUserId;
    void [native, user];
  }
  const p = await h.getProfile();
  if (p.status === "ok") {
    const stamp: number = p.data.profile.device.timestamp;
    const raw: HapticGamepad = p.raw;
    void [stamp, raw];
  }
  const c = h.api.connection();
  const native = await c.api.actuator.playEffect("dual-rumble", {
    duration: 0,
  });
  const close = await c.close();
  const pending: number = close.pendingRequests;
  void [native, pending];
  // @ts-expect-error Gamepad output does not create a heart-rate sensor.
  h.getHeartRate();
  // @ts-expect-error Native effect names remain concrete.
  h.command("play", { effect: "thermal" });
  h.command("play", {
    effect: "dual-rumble",
    // @ts-expect-error Trigger-only parameters are not silently accepted for dual-rumble.
    parameters: { leftTrigger: 0.2 },
  });
  // @ts-expect-error Setup cannot retarget the registered device.
  h.start({ index: 1 });
  await h.command("stop");
  await h.disconnect();
  const direct = connectGamepadHaptics(options);
  await direct.play({ effect: "dual-rumble" });
  await direct.close();
}
void hints;
