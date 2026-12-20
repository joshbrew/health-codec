import { createHealthApi } from "health-codec/api";
import {
  connectGameControllerHaptics,
  discoverGameControllers,
  gameControllerHapticsDevice,
  createWebKitGameControllerHapticsBridge,
  type GameControllerHapticsBridge,
  type GameControllerHapticsWebKitHost,
} from "health-codec/local/apple-gamecontroller";
import {
  connectAppleHaptics,
  type CoreHapticsBridge,
} from "health-codec/local/apple-haptics";
declare const bridge: GameControllerHapticsBridge & {
  nativeExtension(): string;
};
declare const host: GameControllerHapticsWebKitHost;
declare const deviceBridge: CoreHapticsBridge;
async function hints() {
  const controllers = await discoverGameControllers(bridge),
    target = {
      controllerId: controllers[0]!.id,
      localityId: controllers[0]!.supportedLocalities[0]!.id,
    };
  const c = await connectGameControllerHaptics({
    bridge,
    target,
    onEvent(e) {
      const id: string = e.controllerId;
      void id;
    },
  });
  const scope: "controller-locality" = c.profile().capabilities.scope,
    audio: "unknown" = c.api.opened.capabilities.supportsAudio,
    ext: string = c.api.bridge.nativeExtension();
  void [scope, audio, ext];
  const p = await c.prepare({
    ahap: {
      Version: 1,
      Pattern: [{ Event: { EventType: "HapticTransient", Time: 0 } }],
    },
  });
  await c.play(p);
  await c.command("seek", { ...p, offset: 0 });
  // @ts-expect-error Controller audio is not host-device capability information.
  const supported: boolean = c.profile().capabilities.supportsAudio;
  void supported;
  // @ts-expect-error Explicit controller and locality required.
  connectGameControllerHaptics({ bridge });
  const h = createHealthApi({
    controller: gameControllerHapticsDevice({ bridge, target }),
  }).device("controller");
  await h.start({});
  await h.command("pause", p);
  const native: string = h.api.connection().api.bridge.nativeExtension();
  void native;
  // @ts-expect-error Haptic locality access does not invent EEG samples.
  h.getEeg();
  // @ts-expect-error Native seek requires offset.
  h.command("seek", p);
  const b: GameControllerHapticsBridge =
    createWebKitGameControllerHapticsBridge(host);
  void b;
  const device = await connectAppleHaptics({ bridge: deviceBridge });
  const deviceScope: "device" = device.profile().capabilities.scope,
    deviceAudio: boolean = device.profile().capabilities.supportsAudio;
  void [deviceScope, deviceAudio];
  await c.close();
  await h.disconnect();
  await device.close();
}
void hints;
