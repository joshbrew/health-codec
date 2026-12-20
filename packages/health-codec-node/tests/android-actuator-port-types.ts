import {
  createAndroidActuatorPortHost,
  installAndroidActuatorBootstrap,
  waitForAndroidActuatorHost,
  type AndroidActuatorPort,
} from "health-codec/local/android-actuator-transport";
import {
  createAndroidVibratorBridge,
  connectAndroidVibrator,
} from "health-codec/local/android-vibrator";
import {
  createAndroidVibratorManagerBridge,
  connectAndroidVibratorManager,
} from "health-codec/local/android-vibrator-manager";
declare const port: AndroidActuatorPort & { nativeExtension(): string };
async function hints() {
  const h = createAndroidActuatorPortHost(port, "selected-token-000000001", {
      protocol: "vibrator",
    }),
    c = await connectAndroidVibrator({
      bridge: createAndroidVibratorBridge(h),
    });
  const native: string = c.api.bridge.host.port.nativeExtension(),
    protocol: "vibrator" = h.protocol;
  await c.play({ effect: { kind: "one-shot", durationMs: 10, amplitude: -1 } });
  await c.getFrequencyProfile();
  await c.close();
  h.close();
  void [native, protocol];
  const binding = installAndroidActuatorBootstrap(window, {
    protocol: "vibrator-manager",
    async onHost(host) {
      const p: MessagePort = host.port,
        kind: "vibrator-manager" = host.protocol;
      const m = await connectAndroidVibratorManager({
        bridge: createAndroidVibratorManagerBridge(host),
      });
      await m.getVibratorProfile("default");
      await m.close();
      void [p, kind];
    },
  });
  binding.close();
  const once = await waitForAndroidActuatorHost(window, {
    protocol: "vibrator",
    timeoutMs: 1000,
  });
  const p: MessagePort = once.port;
  void p;
  once.close();
  createAndroidActuatorPortHost(port, "selected-token-000000001", {
    // @ts-expect-error Select an actual native actuator protocol.
    protocol: "view-feedback",
  });
  // @ts-expect-error Callback required.
  installAndroidActuatorBootstrap(window, { protocol: "vibrator" });
  // @ts-expect-error Concrete port has no invented device APIs.
  h.port.getEeg();
}
void hints;
