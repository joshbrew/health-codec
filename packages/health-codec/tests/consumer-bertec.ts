import { createHealthApi, type HealthEventBatch } from "../dist/api/index.js";
import {
  bertecSourceDevice,
  type BertecConnection,
  type BertecReading,
  type BertecMapping,
  decodeBertecFrames,
} from "../dist/local/bertec.js";
declare const connection: BertecConnection;
const options = {
  source: {
    targetUserId: "owner",
    connectionId: "force",
    deviceId: "plates",
    transport: "native",
  },
  serialNumbers: ["plate-a"],
  connect: () => connection,
};
const d = createHealthApi({
  d: bertecSourceDevice(
    {
      force: [{ serial: "plate-a", channel: 2, unit: "N", axis: "z" }],
      torque: [{ serial: "plate-a", channel: 3, unit: "N*m" }],
      events: true,
      profile: true,
    },
    options,
  ),
}).device("d");
const r = await d.getForce();
if (r.status === "ok") {
  const values: Float32Array = r.data.force.channels[0].values,
    ticks: BigUint64Array = r.data.force.channels[0].timestamps;
  void [values, ticks];
}
const t = await d.getTorque();
if (t.status === "ok") {
  const unit: string = t.data.torque.channels[0].unit;
  void unit;
}
const e = await d.getEvents();
if (e.status === "ok") {
  const events: HealthEventBatch<BertecReading> = e.data.events;
  void events;
}
const hz = await d.api
  .connection()
  .command("deviceDataRate", { deviceIndex: 0 });
const exact: bigint = hz.updatedWhen;
void exact;
// @ts-expect-error Device index is required.
d.api.connection().command("deviceDataRate", {});
// @ts-expect-error Unsupported native method.
d.api.connection().command("resetEverything", {});
// @ts-expect-error Unselected ECG is not a method.
d.getEcg();
// @ts-expect-error One canonical native API.
d.specific;
declare const dynamic: BertecMapping;
const u = createHealthApi({ u: bertecSourceDevice(dynamic, options) }).device(
  "u",
);
// @ts-expect-error An optional mapping cannot promise force.
u.getForce();
void decodeBertecFrames;
