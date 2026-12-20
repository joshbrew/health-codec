import { createHealthApi, type HealthEventBatch } from "../dist/api/index.js";
import {
  goDirectDevice,
  openGoDirect,
  decodeGoDirectPacket,
  type GoDirectMapping,
  type GoDirectLink,
  type GoDirectReading,
  type GoDirectReply,
} from "../dist/local/vernier.js";
declare const link: GoDirectLink;
const options = {
  source: {
    targetUserId: "owner",
    connectionId: "capture",
    deviceId: "device",
    transport: "bluetooth",
  },
  expectedDeviceId: "selected",
  openLink: () => link,
};
const b = createHealthApi({
  b: goDirectDevice(
    { ecg: 0, emg: [1, 2], events: true },
    { ...options, periodUs: 10000 },
  ),
}).device("b");
const r = await b.getEcg();
if (r.status === "ok") {
  const channel: 0 = r.data.ecg.channels[0].channel;
  const unit: string = r.data.ecg.channels[0].sensor.unit;
  const maxPeriod: bigint = r.data.ecg.channels[0].sensor.maxPeriodUs;
  const samples: Float32Array | Int32Array = r.data.ecg.channels[0].values;
  void [channel, unit, maxPeriod, samples];
  // @ts-expect-error This explicit mapping has no temperature getter.
  b.getTemperature();
}
const status = await b.api.connection().command("getStatus", {});
const percent: number = status.data.batteryPercent;
const info: GoDirectReply<"getInfo"> = await b.api
  .connection()
  .command("getInfo", {});
const serial: string = info.data.serialNumber;
void [percent, serial];
const e = await b.getEvents();
if (e.status === "ok") {
  const batch: HealthEventBatch<GoDirectReading> = e.data.events;
  void batch;
}
// @ts-expect-error getSensorInfo requires an explicit channel.
b.api.connection().command("getSensorInfo", {});
// @ts-expect-error Exact expected period input uses microseconds.
b.api.connection().command("setPeriod", { period: 10 });
const native = await openGoDirect(options);
const s = await native.command("getSensorInfo", { channel: 31 });
const id: number = s.data.sensorId;
void id;
declare const uncertain: GoDirectMapping;
const u = createHealthApi({
  u: goDirectDevice(uncertain, { ...options, periodUs: 10000 }),
}).device("u");
// @ts-expect-error An optional dynamic mapping does not promise ECG.
u.getEcg();
const p = decodeGoDirectPacket(new Uint8Array(8));
if (p.kind === "measurements") {
  const clock: "unspecified" = p.clock.kind;
  void clock;
}
if (p.kind === "measurements" && p.measurementType === 9) {
  const exact: Int32Array = p.channels[0].values;
  void exact;
}
declare const reply: GoDirectReply;
if (reply.command === "getSensorInfo") {
  const exact: bigint = reply.data.maxPeriodUs;
  void exact;
}
