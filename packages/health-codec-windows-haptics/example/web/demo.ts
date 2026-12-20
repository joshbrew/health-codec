import { createHealthApi } from "health-codec/api";
import {
  installWindowsInputHapticsBootstrap,
  createWindowsInputHapticsBridge,
  windowsInputHapticsDevice,
  type WindowsInputWebViewHost,
} from "health-codec/local/windows-input-haptics";
const state = document.querySelector<HTMLElement>("#state")!,
  receipt = document.querySelector<HTMLElement>("#receipt")!,
  buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("button"));
function disabled(value: boolean) {
  for (const b of buttons) b.disabled = value;
}
function device(host: WindowsInputWebViewHost) {
  return createHealthApi({
    input: windowsInputHapticsDevice({
      bridge: createWindowsInputHapticsBridge(host),
    }),
  }).device("input");
}
let current: ReturnType<typeof device> | undefined;
installWindowsInputHapticsBootstrap(window, {
  onError(error) {
    state.textContent = String(error);
  },
  async onHost(host) {
    const d = device(host);
    current = d;
    disabled(true);
    state.textContent = "Connecting…";
    host.signal.addEventListener(
      "abort",
      () => {
        if (current === d) {
          current = undefined;
          disabled(true);
          state.textContent =
            "Paused. Use the native Connect button to offer a fresh connection.";
        }
      },
      { once: true },
    );
    await d.start({});
    if (current !== d || host.closed) return;
    disabled(false);
    state.textContent = "Connected. Enable feedback above, then choose a cue.";
    receipt.textContent = JSON.stringify(
      await d.command("snapshot", {}),
      null,
      2,
    );
  },
});
for (const button of buttons)
  button.addEventListener("click", async () => {
    const d = current;
    if (!d) return;
    disabled(true);
    try {
      const result =
        button.dataset.action === "play"
          ? await d.command("play", {
              kind: "waveform",
              waveform: 0,
              waveformFallback: 0,
            })
          : button.dataset.action === "stop"
            ? await d.command("stop", {})
            : await d.command("snapshot", {});
      receipt.textContent = JSON.stringify(result, null, 2);
    } catch (error) {
      receipt.textContent = String(error);
    } finally {
      if (current === d) disabled(false);
    }
  });
