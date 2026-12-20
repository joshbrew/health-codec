import { createHealthApi } from "health-codec/api";
import {
  connectAndroidViewFeedback,
  androidViewFeedbackDevice,
  createAndroidViewFeedbackBridge,
  androidViewFeedbackConstants,
  type AndroidViewFeedbackBridge,
  type AndroidViewFeedbackHost,
} from "health-codec/local/android-view-feedback";
declare const bridge: AndroidViewFeedbackBridge & { nativeExtension(): number },
  host: AndroidViewFeedbackHost & { nativeExtension(): string };
async function hints() {
  const c = await connectAndroidViewFeedback({ bridge });
  const ext: number = c.api.bridge.nativeExtension(),
    sdk: number = c.profile().capabilities.sdkInt,
    output: "unknown" = c.profile().capabilities.physicalOutput;
  void [ext, sdk, output];
  const result = await c.play({ type: "LONG_PRESS", flags: 0 });
  const performed: boolean = result.performed;
  void performed;
  const d = createHealthApi({
    view: androidViewFeedbackDevice({ bridge }),
  }).device("view");
  await d.start({});
  const r = await d.command("play", { type: "NO_HAPTICS" });
  if (r.status === "ok") {
    const raw: boolean = r.data.performed;
    void raw;
  }
  const b = createAndroidViewFeedbackBridge(host),
    native: string = b.host.nativeExtension();
  void native;
  // @ts-expect-error Flags preserve the documented native bits only.
  c.play({ type: "LONG_PRESS", flags: 4 });
  // @ts-expect-error No invented vibration duration on a UI-feedback cue.
  d.command("play", { type: "CONFIRM", duration: 100 });
  // @ts-expect-error Android UI feedback does not expose physical cancellation.
  c.stop();
  // @ts-expect-error Actuator access does not fabricate EEG sensors.
  d.getEeg();
  const constant: (typeof androidViewFeedbackConstants)[number]["name"] =
    "KEYBOARD_TAP";
  void constant;
  await c.close();
  await d.disconnect();
}
void hints;
