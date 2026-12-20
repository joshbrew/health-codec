import { createHealthApi } from "../dist/api/index.js";
import {
  viatomBpm188Device,
  viatomBpm188HistoryDevice,
  type ViatomBpm188Options,
} from "../dist/local/viatom/bpm188.js";
declare const options: ViatomBpm188Options;
const live = createHealthApi({
  d: viatomBpm188Device(
    { pressure: true, bloodPressure: true, events: true, profile: true },
    { ...options, deviceUserId: 1 },
  ),
}).device("d");
await live.start({});
const result = await live.getBloodPressure();
if (result.status === "ok") {
  const id: number = result.data.bloodPressure.deviceUserIdRaw;
  const precision: "minute" = result.data.bloodPressure.calendar.precision;
  void [id, precision];
}
const state = await live.api.connection().getState();
const name: string | null = state.data.state;
const info = await live.api.connection().getInfo();
const version: number = info.mainVersionRaw;
// @ts-expect-error INFO has no unique serial identity.
info.serial;
// @ts-expect-error No unselected getter in hints.
live.getHeartRate();
const history = createHealthApi({
  d: viatomBpm188HistoryDevice(
    { bloodPressure: true, heartRate: true, profile: true },
    { ...options, deviceUserId: 0 },
  ),
}).device("d");
await history.start({});
const rows = await history.getBloodPressure();
if (rows.status === "ok") {
  const store: number = rows.data.bloodPressure.records[0].storeId;
  if (rows.raw.kind === "records") {
    const raw: Uint8Array = rows.raw.block.records[0].frame.raw;
    void raw;
  }
  void store;
}
const profile = await history.getProfile();
if (profile.status === "ok") {
  const complete: true = profile.data.profile.complete;
  const identity: "selected-link-and-firmware-only" =
    profile.data.profile.native.identity;
  void [complete, identity];
}
const admin = history.api.connection().history();
const terminal: boolean = admin.bankEnds[0].data.bankTerminal;
// @ts-expect-error No invented waveform API.
history.getEcg();
// @ts-expect-error One canonical native property.
history.specific;
void [name, version, terminal];
