import { createHealthApi, type HealthEventBatch } from "../dist/api/index.js";
import {
  movisensDevice,
  decodeMovisens,
  openMovisens,
  type MovisensLink,
  type MovisensReading,
  type MovisensMapping,
} from "../dist/local/movisens.js";
declare const link: MovisensLink;
const options = {
  protocol: "docs-1.15" as const,
  source: {
    targetUserId: "owner",
    connectionId: "capture",
    deviceId: "registration",
    transport: "bluetooth",
  },
  expectedDeviceId: "selected",
  openLink: () => link,
};
const b = createHealthApi({
  b: movisensDevice(
    { heartRate: "hrMean", hrv: ["rmssd", "hrvIsValid"], events: "tapMarker" },
    { ...options, allowWrites: true },
  ),
}).device("b");
const r = await b.getHeartRate();
if (r.status === "ok") {
  const n: number = r.data.heartRate.samples[0].data.hrMean;
  void n;
  // @ts-expect-error HR data does not contain temperature.
  r.data.heartRate.samples[0].data.temperature;
}
const h = await b.getHrv();
if (h.status === "ok") {
  const d = h.data.hrv;
  if (d.key === "rmssd") {
    const n: number = d.samples[0].data.rmssd;
    void n;
  } else {
    const v: boolean = d.samples[0].data.hrvIsValid;
    void v;
  }
}
const e = await b.getEvents();
if (e.status === "ok") {
  const batch: HealthEventBatch<MovisensReading<"tapMarker">> = e.data.events;
  void batch;
}
await b.api.connection().write("currentTimeMs", { time: 1234567890123456789n });
// @ts-expect-error Sensor output is read-only.
b.api.connection().write("hrMean", { hrMean: 3 });
// @ts-expect-error No EEG mapping or BLE raw EEG contract.
b.getEeg();
const plain = await openMovisens({ ...options, subscriptions: [] });
// @ts-expect-error Native writes require explicit opt in.
plain.write("startMeasurement", { duration: 5 });
const raw = decodeMovisens("edaSclMean", new Uint8Array(2), "docs-1.15");
const value: number = raw.samples[0].native.edaSclMean;
void value;
declare const dynamic: MovisensMapping;
const uncertain = createHealthApi({
  b: movisensDevice(dynamic, options),
}).device("b");
// @ts-expect-error Optional mappings cannot promise getters.
uncertain.getHeartRate();
