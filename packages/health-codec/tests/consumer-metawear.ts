import { createHealthApi, type HealthEventBatch } from "../dist/api/index.js";
import {
  metaWearDevice,
  createMetaWear,
  type MetaWearLink,
  type MetaWearMapping,
  type MetaWearReading,
  decodeMetaWearPacket,
} from "../dist/local/metawear.js";
declare const link: MetaWearLink;
const options = {
  profile: "metawear-1" as const,
  source: {
    targetUserId: "owner",
    connectionId: "capture",
    deviceId: "selected",
    transport: "bluetooth",
  },
  expectedDeviceId: "selected",
  openLink: () => link,
  acquisition: {
    accelerometer: { rateHz: 100 as const, rangeG: 4 as const },
    switch: true as const,
  },
};
const d = createHealthApi({
  d: metaWearDevice(
    { accelerometer: true, temperature: 0, events: true },
    options,
  ),
}).device("d");
const r = await d.getAccelerometer();
if (r.status === "ok") {
  const counts: Int16Array = r.data.accelerometer.counts,
    values: Float64Array = r.data.accelerometer.values;
  const sensor: "accelerometer" = r.data.accelerometer.sensor;
  const unit: "g" = r.data.accelerometer.unit;
  void [counts, values, sensor, unit];
}
const temp = await d.getTemperature();
if (temp.status === "ok") {
  const driver: number | undefined = temp.data.temperature.driver;
  const channel: number = temp.data.temperature.channel;
  const unit: "degC" = temp.data.temperature.unit;
  void [driver, channel, unit];
}
const event = await d.getEvents();
if (event.status === "ok") {
  const batch: HealthEventBatch<MetaWearReading> = event.data.events;
  void batch;
}
const native = d.api.connection();
await native.readTemperature(2);
await native.readIdentity("firmware");
// @ts-expect-error Native identities are a closed documented field set.
native.readIdentity("patient");
// @ts-expect-error No unregistered EEG getter.
d.getEeg();
// @ts-expect-error No alias for native API.
d.specific;
// @ts-expect-error No implicit vendor SDK or unsupported profile.
createMetaWear({ ...options, profile: "any" });
createMetaWear({
  ...options,
  // @ts-expect-error Exact supported ODR values.
  acquisition: { accelerometer: { rateHz: 123, rangeG: 4 } },
});
declare const uncertain: MetaWearMapping;
const u = createHealthApi({ u: metaWearDevice(uncertain, options) }).device(
  "u",
);
// @ts-expect-error An optional mapping cannot promise a getter.
u.getAccelerometer();
const packet = decodeMetaWearPacket(new Uint8Array(2));
if (packet.kind === "logs") {
  const tick: number = packet.entries[0].tick;
  void tick;
}
