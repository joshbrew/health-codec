import {
  createBertec,
  bertecDevice,
  type BertecOptions,
} from "health-codec-node/bertec";
import { createHealthApi } from "health-codec/api";
declare const options: BertecOptions;
const c = createBertec(options);
await c.ready;
const receiveBytes: number = c.stats().receiveBufferBytes;
void receiveBytes;
const result = await c.command("effectiveDataRate", {});
const time: bigint = result.updatedWhen;
const control = await c.command("currentControl", {});
const pinMode: number = control.syncPinMode;
const settings = await c.command("settings", {});
const averaging: number = settings.averaging;
const limits = await c.command("frequencyGenerationLimits", { deviceIndex: 0 });
const hz: number = limits.maximumHz;
const noise: number = await c.command("zeroLevelNoise", {
  deviceIndex: 0,
  channelIndex: 2,
});
void [pinMode, averaging, hz, noise];
bertecDevice(
  { profile: true },
  { ...options, streamControl: { syncPinMode: 6 }, averaging: 1 },
);
bertecDevice(
  { profile: true },
  // @ts-expect-error Internal clock output modes are not part of this selected route.
  { ...options, streamControl: { syncPinMode: 2 } },
);
// @ts-expect-error Native channel index is required for zero noise diagnostics.
c.command("zeroLevelNoise", { deviceIndex: 0 });
void time;
const d = createHealthApi({
  d: bertecDevice(
    { activity: true, force: [{ serial: "a", channel: 2, unit: "N" }] },
    options,
  ),
}).device("d");
const f = await d.getForce();
if (f.status === "ok") {
  const values: Float32Array = f.data.force.channels[0].values;
  void values;
}
// @ts-expect-error No output pin controls are exposed by this route.
c.command("setPinMode", { pin: 1 });
// @ts-expect-error Explicit Python/library selection is required.
createBertec({
  profile: "bertec-2.57-le-pack8",
  source: options.source,
  serialNumbers: ["a"],
});
