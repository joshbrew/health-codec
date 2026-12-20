import { createHealthApi } from "health-codec/api";
import {
  connectAndroidVibrator,
  androidVibratorDevice,
  createAndroidVibratorBridge,
  type AndroidVibratorBridge,
  type AndroidVibratorHost,
  type AndroidVibratorEffect,
} from "health-codec/local/android-vibrator";
declare const bridge: AndroidVibratorBridge & { vendor(): string },
  host: AndroidVibratorHost & { vendor(): number };
async function hints() {
  const c = await connectAndroidVibrator({ bridge }),
    native: string = c.api.bridge.vendor();
  const d = createHealthApi({
    motor: androidVibratorDevice({ bridge }),
  }).device("motor");
  await d.start({});
  const r = await d.command("play", {
    effect: { kind: "waveform", timingsMs: [0, 20], repeat: 1 },
  });
  if (r.status === "ok") {
    const completion: "unobserved" = r.data.completion;
    void completion;
  }
  const codes: readonly (0 | 1 | 2)[] = (await c.getEffectSupport([0, 5]))
    .support;
  const reliable: boolean = (await c.getPrimitiveSupport([1, 8]))
    .individualResultsReliable;
  const cancelled: true = (await c.stop()).cancelRequested;
  const b = createAndroidVibratorBridge(host),
    fullNative: number = b.host.vendor();
  const effect: AndroidVibratorEffect = {
    kind: "repeating",
    effect: { kind: "predefined", id: 0 },
  };
  void [native, codes, reliable, cancelled, fullNative, effect];
  // @ts-expect-error Unknown public predefined ID.
  c.play({ effect: { kind: "predefined", id: 4 } });
  // @ts-expect-error Native primitive enum, not arbitrary scalar.
  c.getPrimitiveSupport([9]);
  c.play({
    effect: {
      kind: "repeating",
      // @ts-expect-error Finite inputs required by native repeating-effect wrapper.
      effect: { kind: "waveform", timingsMs: [10], repeat: 0 },
    },
  });
  c.play({
    effect,
    // @ts-expect-error Vibration and audio attribute namespaces remain distinct.
    attributes: { kind: "vibration", usage: 18, contentType: 4 },
  });
  // @ts-expect-error No fabricated sensor access.
  d.getEeg();
  await c.close();
  await d.disconnect();
}
void hints;
