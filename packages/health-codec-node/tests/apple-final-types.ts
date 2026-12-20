import {
  connectAppleHaptics,
  appleHapticsDevice,
  type CoreHapticsBridge,
} from "health-codec/local/apple-haptics";
import {
  connectGameControllerHaptics,
  type GameControllerHapticsBridge,
} from "health-codec/local/apple-gamecontroller";
import {
  connectUIKitFeedback,
  type UIKitFeedbackBridge,
} from "health-codec/local/apple-uikit";
import {
  connectWatchKitFeedback,
  type WatchKitFeedbackBridge,
} from "health-codec/local/apple-watchkit";
import {
  connectAppKitFeedback,
  type AppKitFeedbackBridge,
} from "health-codec/local/apple-appkit";
import { createHealthApi } from "health-codec/api";
declare const core: CoreHapticsBridge & { extension(): number },
  game: GameControllerHapticsBridge & { extension(): number },
  uikit: UIKitFeedbackBridge,
  watch: WatchKitFeedbackBridge,
  mac: AppKitFeedbackBridge;
async function hints() {
  const c = await connectAppleHaptics({
    bridge: core,
    onEvent: async (e) => {
      const kind: "completed" | "stopped" | "reset" | "closed" = e.kind;
      void kind;
    },
    onCallbackError: async (error) => {
      void error;
    },
  });
  const scope: "device" = c.api.opened.capabilities.scope,
    audio: boolean = c.profile().capabilities.supportsAudio,
    extension: number = c.api.bridge.extension();
  void [scope, audio, extension];
  const device = createHealthApi({
    core: appleHapticsDevice({ bridge: core }),
  }).device("core");
  await device.start({});
  const profile = await device.getProfile();
  if (profile.status === "ok") {
    const s: "device" = profile.data.profile.capabilities.scope,
      a: boolean = profile.data.profile.capabilities.supportsAudio;
    void [s, a];
  }
  const custom: number = device.api.connection().api.bridge.extension();
  void custom;
  await device.disconnect();
  const g = await connectGameControllerHaptics({
    bridge: game,
    target: { controllerId: "selected-connection", localityId: "reported-id" },
    onEvent: async (e) => {
      const id: string = e.localityId;
      void id;
    },
  });
  const gs: "controller-locality" = g.profile().capabilities.scope,
    ga: "unknown" = g.profile().capabilities.supportsAudio;
  void [gs, ga];
  // @ts-expect-error Native command signals must be AbortSignals.
  c.command("snapshot", {}, {});
  // @ts-expect-error External controller audio is not a host-device boolean.
  const bad: boolean = g.profile().capabilities.supportsAudio;
  void bad;
  const ui = await connectUIKitFeedback({ bridge: uikit }),
    w = await connectWatchKitFeedback({ bridge: watch }),
    m = await connectAppKitFeedback({ bridge: mac });
  await ui.snapshot();
  await w.snapshot();
  await m.snapshot();
  await Promise.all([c.close(), g.close(), ui.close(), w.close(), m.close()]);
}
void hints;
