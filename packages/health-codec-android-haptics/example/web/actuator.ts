import {
  installAndroidActuatorBootstrap,
  type AndroidActuatorPortHost,
} from "health-codec/local/android-actuator-transport";
import { createHealthApi } from "health-codec/api";
import {
  createAndroidVibratorBridge,
  androidVibratorDevice,
} from "health-codec/local/android-vibrator";
import {
  createAndroidVibratorManagerBridge,
  androidVibratorManagerDevice,
} from "health-codec/local/android-vibrator-manager";
const state = document.querySelector<HTMLElement>("#state")!,
  receipt = document.querySelector<HTMLElement>("#receipt")!,
  buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("button"));
function disable(value: boolean) {
  for (const b of buttons) b.disabled = value;
}
function device(host: AndroidActuatorPortHost<MessagePort>) {
  const effect = { kind: "one-shot", durationMs: 20, amplitude: -1 } as const;
  if (host.protocol === "vibrator-manager") {
    const d = createHealthApi({
      motors: androidVibratorManagerDevice({
        bridge: createAndroidVibratorManagerBridge(host),
      }),
    }).device("motors");
    return {
      start: () => d.start({}),
      play: () => d.command("play", { combination: { kind: "all", effect } }),
      stop: () => d.command("stop", {}),
      snapshot: () => d.command("snapshot", {}),
    };
  }
  const d = createHealthApi({
    motor: androidVibratorDevice({ bridge: createAndroidVibratorBridge(host) }),
  }).device("motor");
  return {
    start: () => d.start({}),
    play: () => d.command("play", { effect }),
    stop: () => d.command("stop", {}),
    snapshot: () => d.command("snapshot", {}),
  };
}
let current: ReturnType<typeof device> | undefined;
const protocol = new URL(location.href).searchParams.get("protocol");
if (protocol !== "vibrator" && protocol !== "vibrator-manager")
  throw Error("Native actuator protocol required");
installAndroidActuatorBootstrap(window, {
  protocol,
  onError(error) {
    state.textContent = String(error);
  },
  async onHost(host) {
    const d = device(host);
    current = d;
    disable(true);
    state.textContent = "Connecting…";
    host.signal.addEventListener(
      "abort",
      () => {
        if (current === d) {
          current = undefined;
          disable(true);
          state.textContent = "Paused. Waiting for a fresh native connection…";
        }
      },
      { once: true },
    );
    await d.start();
    if (current !== d || host.closed) return;
    disable(false);
    state.textContent = "Connected. Enable vibration above, then choose a cue.";
  },
});
for (const b of buttons)
  b.addEventListener("click", async () => {
    const d = current;
    if (!d) return;
    disable(true);
    try {
      const action = b.dataset.action as "play" | "stop" | "snapshot";
      receipt.textContent = JSON.stringify(await d[action](), null, 2);
    } catch (error) {
      receipt.textContent = String(error);
    } finally {
      if (current === d) disable(false);
    }
  });
