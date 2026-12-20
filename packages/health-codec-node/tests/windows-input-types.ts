import { createHealthApi } from "health-codec/api";
import {
  connectWindowsInputHaptics,
  createWindowsInputHapticsBridge,
  windowsInputHapticsDevice,
  type WindowsInputHapticsHost,
  type WindowsInputHapticsPlay,
  type WindowsHapticsTicks,
} from "health-codec/local/windows-input-haptics";
declare const host: WindowsInputHapticsHost & { nativeManagerTool(): number };
async function hints() {
  const bridge = createWindowsInputHapticsBridge(host),
    c = await connectWindowsInputHaptics({ bridge });
  const native: number = c.api.bridge.host.nativeManagerTool();
  const ticks: WindowsHapticsTicks =
    c.profile().state.controller!.supportedFeedback[0]!.durationTicks;
  await c.play({ kind: "waveform", waveform: 0, waveformFallback: 0 });
  await c.play({
    kind: "duration",
    waveform: 1,
    waveformFallback: 0,
    intensity: 0,
    playDurationTicks: "9223372036854775807",
  });
  await c.play({
    kind: "play-count",
    waveform: 1,
    waveformFallback: 0,
    intensity: 1,
    playCount: 1,
    replayPauseIntervalTicks: 0,
  });
  const raw: boolean = (await c.stop()).result;
  await c.snapshot();
  await c.close();
  const stop: boolean | null | undefined = c.api.lastNativeClose?.stopResult;
  const d = createHealthApi({
    input: windowsInputHapticsDevice({ bridge }),
  }).device("input");
  await d.start({});
  await d.command("play", {
    kind: "waveform",
    waveform: 0,
    waveformFallback: 0,
  });
  await d.command("snapshot", {});
  await d.disconnect();
  // @ts-expect-error Duration overload needs explicit intensity and native ticks.
  const wrong: WindowsInputHapticsPlay = {
    kind: "duration",
    waveform: 0,
    waveformFallback: 0,
  };
  // @ts-expect-error No fabricated EEG getters on an output handle.
  c.getEeg();
  // @ts-expect-error Typed connection exposes the original host,not arbitrary native globals.
  c.api.bridge.host.fakeMethod();
  void [native, ticks, raw, stop, wrong];
}
void hints;
