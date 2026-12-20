import { createHealthApi } from "health-codec/api";
import {
  connectAndroidVibratorManager,
  androidVibratorManagerDevice,
  createAndroidVibratorManagerBridge,
  type AndroidVibratorManagerBridge,
  type AndroidVibratorHost,
  type AndroidVibratorEffect,
} from "health-codec/local/android-vibrator-manager";
declare const bridge: AndroidVibratorManagerBridge & { vendor(): string },
  host: AndroidVibratorHost & { vendor(): number };
async function hints() {
  const c = await connectAndroidVibratorManager({ bridge }),
    native: string = c.api.bridge.vendor(),
    ids: readonly number[] = c.profile().capabilities.vibratorIds;
  const effect: AndroidVibratorEffect = { kind: "predefined", id: 0 };
  await c.play({
    combination: { kind: "parallel", effects: [{ vibratorId: 0, effect }] },
    attributes: { kind: "vibration", usage: 18 },
  });
  const codes: readonly (0 | 1 | 2)[] = (
    await c.getEffectSupport("default", [0, 5])
  ).support;
  const reliable: true = (await c.getPrimitiveSupport(0, [1, 8]))
    .individualResultsReliable;
  const b = createAndroidVibratorManagerBridge(host),
    extension: number = b.host.vendor();
  const d = createHealthApi({
    motors: androidVibratorManagerDevice({ bridge }),
  }).device("motors");
  await d.start({});
  const r = await d.command("targetProfile", { vibratorId: "default" });
  if (r.status === "ok") {
    const rawId: number | undefined = r.data.capabilities.vibratorId;
    void rawId;
  }
  c.play({
    combination: {
      kind: "parallel",
      // @ts-expect-error Explicit motor entries take enumerated numeric IDs, not the composite/default selector.
      effects: [{ vibratorId: "default", effect }],
    },
  });
  c.play({
    combination: { kind: "all", effect },
    // @ts-expect-error Manager has no AudioAttributes overload.
    attributes: { kind: "audio", usage: 13 },
  });
  // @ts-expect-error Native predefined enum.
  c.getEffectSupport(0, [4]);
  // @ts-expect-error No invented target-specific cancellation bit mask.
  d.command("stop", { vibratorId: 0 });
  // @ts-expect-error No fabricated sensor getters on a haptics manager.
  d.getEeg();
  void [native, ids, codes, reliable, extension];
  await c.close();
  await d.disconnect();
}
void hints;
