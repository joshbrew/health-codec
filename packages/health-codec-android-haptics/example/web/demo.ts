import { createHealthApi } from "health-codec/api";
import {
  installAndroidViewFeedbackBootstrap,
  createAndroidViewFeedbackBridge,
  androidViewFeedbackDevice,
  type AndroidViewFeedbackType,
} from "health-codec/local/android-view-feedback";
const status = document.querySelector<HTMLElement>("#state")!,
  receipt = document.querySelector<HTMLElement>("#receipt")!,
  buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("button"));
function disabled(value: boolean) {
  for (const button of buttons) button.disabled = value;
}
let current: ReturnType<typeof createDevice> | undefined;
function createDevice(
  host: Parameters<typeof createAndroidViewFeedbackBridge>[0],
) {
  return createHealthApi({
    view: androidViewFeedbackDevice({
      bridge: createAndroidViewFeedbackBridge(host),
    }),
  }).device("view");
}
installAndroidViewFeedbackBootstrap(window, {
  onError(error) {
    status.textContent = String(error);
  },
  async onHost(host) {
    const device = createDevice(host);
    current = device;
    disabled(true);
    status.textContent = "Connecting…";
    host.signal.addEventListener(
      "abort",
      () => {
        if (current === device) {
          current = undefined;
          disabled(true);
          status.textContent = "Paused. Waiting for a fresh native connection…";
        }
      },
      { once: true },
    );
    try {
      await device.start({});
    } catch (error) {
      if (current === device && !host.closed)
        status.textContent = String(error);
      return;
    }
    if (host.closed || current !== device) return;
    disabled(false);
    status.textContent = "Connected. Choose a cue.";
  },
});
for (const button of buttons)
  button.addEventListener("click", async () => {
    const device = current;
    if (!device) return;
    disabled(true);
    try {
      receipt.textContent = JSON.stringify(
        await device.command("play", {
          type: button.dataset.cue as AndroidViewFeedbackType,
        }),
        null,
        2,
      );
    } catch (error) {
      receipt.textContent = String(error);
    } finally {
      if (current === device) disabled(false);
    }
  });
