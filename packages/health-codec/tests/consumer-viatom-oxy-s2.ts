import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomS2,
  viatomS2Device,
  type ViatomS2Options,
} from "../dist/local/viatom/oxy-s2.js";
declare const options: ViatomS2Options;
const d = createHealthApi({
  s2: viatomS2Device(
    { ppg: "raw-optical", accelerometer: true, sleep: true, profile: true },
    options,
  ),
}).device("s2");
await d.start({});
const c = d.api.connection(),
  meta = c.metadata();
const id: 65 = meta.sdkModelId,
  model: "BBSM S2" = meta.model,
  family: "oxy-s2" = meta.family,
  header: "oxy-s2-info38-sdk139" = meta.info.headerProfile;
void [id, model, family, header];
const packet = await c.read();
if (packet) {
  const kind: "oxy-s2" = packet.kind,
    wire: "oxy-s2" = packet.frame.family;
  void [kind, wire];
}
const p = await d.getPpg();
if (p.status === "ok") {
  const ir: Uint32Array = p.data.ppg.infrared,
    signed: Int32Array = p.data.ppg.infraredSdkSigned;
  void [ir, signed];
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
const ack = await c.setStreaming({
  parameters: true,
  wave: false,
  ppg: true,
  accelerometer: false,
});
const frame: "oxy-s2" = ack.frame.family;
void frame;
// @ts-expect-error This is model65,not a source alias for S3.
const wrong: 199 = meta.sdkModelId;
// @ts-expect-error Unselected getter absent.
d.getHeartRate();
// @ts-expect-error No classic demand/raw getter on this automatic connection.
c.getRawPpg();
// @ts-expect-error Si's hybrid route is not this A5 profile.
createViatomS2({ ...options, model: "Si PO6" });
// @ts-expect-error S3 profile is not accepted by S2's public options.
createViatomS2({ ...options, profile: "oxy-s3-sdk139-plaintext" });
// @ts-expect-error Explicit complete feed state required.
c.setStreaming({ ppg: true });
