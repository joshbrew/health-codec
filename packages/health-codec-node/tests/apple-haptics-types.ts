import { createHealthApi } from "health-codec/api";
import {
  appleHapticsDevice,
  connectAppleHaptics,
  createWebKitCoreHapticsBridge,
  type CoreHapticsBridge,
  type CoreHapticsPlayer,
  type CoreHapticsEvent,
} from "health-codec/local/apple-haptics";
declare const bridge: CoreHapticsBridge & { nativeExtension(): string };
async function hints() {
  const webkit: CoreHapticsBridge = createWebKitCoreHapticsBridge(window);
  void webkit;
  const d = createHealthApi({
    apple: appleHapticsDevice({
      bridge,
      onEvent(e) {
        const kind: CoreHapticsEvent["kind"] = e.kind;
        void kind;
      },
    }),
  }).device("apple");
  await d.start({});
  const result = await d.command("prepare", {
    ahap: {
      Version: 1,
      Pattern: [{ Event: { EventType: "HapticTransient", Time: 0 } }],
    },
  });
  if (result.status === "ok") {
    const p: CoreHapticsPlayer = result.data;
    await d.command("play", p);
    await d.command("seek", { ...p, offset: 0.2 });
    await d.command("configure", { ...p, playbackRate: 1, muted: false });
    await d.command("sendParameters", {
      ...p,
      parameters: [
        { id: "HapticIntensityControl", value: 0.5, relativeTime: 0 },
      ],
    });
    // @ts-expect-error Seek requires an offset in native seconds.
    d.command("seek", p);
    // @ts-expect-error Native playback rate is numeric.
    d.command("configure", { ...p, playbackRate: "fast" });
  }
  const native: string = d.api.connection().api.bridge.nativeExtension();
  void native;
  const c = await connectAppleHaptics({ bridge });
  const attrs = await c.command("parameterAttributes", {
    id: "HapticIntensityControl",
  });
  const minimum: number = attrs.minimumValue;
  const resource = await c.command("registerAudio", {
    name: "app-tone",
    loopEnabled: false,
  });
  const id: string = resource.resource;
  void [minimum, id];
  // @ts-expect-error An owned connection supplies its own native session token.
  c.command("snapshot", { session: "foreign" });
  // @ts-expect-error This actuator route does not fabricate sensor data.
  d.getEeg();
  await c.close();
  await d.disconnect();
}
void hints;
