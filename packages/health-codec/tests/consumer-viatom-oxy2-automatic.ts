import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomOxy2Automatic,
  viatomOxy2AutomaticDevice,
  type ViatomOxy2AutomaticOptions,
} from "../dist/local/viatom/oxy2-models.js";
declare const options: ViatomOxy2AutomaticOptions<"O2Ring SP">;
const d = createHealthApi({
  ring: viatomOxy2AutomaticDevice(
    { ppg: "raw-optical", accelerometer: true, sleep: true, profile: true },
    options,
  ),
}).device("ring");
await d.start({});
const c = d.api.connection(),
  m = c.metadata();
const model: "O2Ring SP" = m.model,
  id: 221 = m.sdkModelId,
  family: "oxy2" = m.family,
  profile: "oxy2-automatic-sdk139-plaintext" = m.profile,
  header: "oxy2-info38-sdk139" = m.info.headerProfile;
void [model, id, family, profile, header];
const r = await c.read();
if (r) {
  const kind: "oxy2" = r.kind,
    wire: "oxy2" = r.frame.family;
  void [kind, wire];
  if (r.data.kind === "ppg") {
    const signed: Int32Array = r.data.infraredSdkSigned;
    void signed;
  }
}
const p = await d.getPpg();
if (p.status === "ok") {
  const ir: Uint32Array = p.data.ppg.infrared,
    rate: null = p.data.ppg.nominalSampleRateHz;
  void [ir, rate];
}
const a = await d.getAccelerometer();
if (a.status === "ok") {
  const x: Int16Array = a.data.accelerometer.x;
  void x;
}
const s = await d.getSleep();
if (s.status === "ok") {
  const raw: number = s.data.sleep.startTimestampRaw;
  void raw;
}
await c.setStreaming({
  parameters: true,
  wave: false,
  ppg: true,
  accelerometer: true,
});
const alternate = createViatomOxy2Automatic({ ...options, model: "O2Ring SF" }),
  otherId: 219 = alternate.metadata().sdkModelId;
void otherId;
// @ts-expect-error Demand/file workflow has its own explicit profile.
createViatomOxy2Automatic({ ...options, profile: "oxy2-models-sdk139" });
// @ts-expect-error Classic labels are not aliases for this dispatcher.
createViatomOxy2Automatic({ ...options, model: "O2M" });
// @ts-expect-error Only selected getters appear.
d.getHeartRate();
// @ts-expect-error Automatic read consumes queued packets;no demand05 native method.
c.getRawPpg();
// @ts-expect-error Demand files cannot run through this push workflow.
c.listFiles();
// @ts-expect-error Every feed state must be explicit.
c.setStreaming({ ppg: true });
createViatomOxy2Automatic({
  ...options,
  // @ts-expect-error This selected plaintext workflow cannot silently accept encrypted file preparation.
  fileAccess: { mode: "host-prepared-plaintext", maxChunkBytes: 64 },
});
