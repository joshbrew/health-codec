import { createHealthApi } from "../dist/api/index.js";
import {
  brainAccessLslDevice,
  type BrainAccessLslConnection,
  type BrainAccessOutputMode,
} from "../dist/local/brainaccess.js";
declare const c: BrainAccessLslConnection & {
  nativeLog(): Promise<{ count: number }>;
};
const device = createHealthApi({
  board: brainAccessLslDevice(
    {
      uid: "observed",
      sourceId: "session-id",
      eeg: ["C3", "C4"],
      accelerometer: true,
      gyroscope: true,
    },
    { connect: (_input: Record<string, never>) => c },
  ),
}).device("board");
await device.start({});
const r = await device.getEeg();
if (r.status === "ok") {
  const normal: "normal" = r.data.eeg.outputMode,
    contact: Float32Array = r.data.eeg.channels[0].contact,
    raw: Float32Array = r.raw.batch.channels[0].values;
  const gap: "not-advertised" = r.raw.brainaccess.gapFill;
  void [normal, contact, raw, gap];
}
const accel = await device.getAccelerometer();
if (accel.status === "ok") {
  const unit: "m/s^2" = accel.data.accelerometer.unit;
  void unit;
}
const gyro = await device.getGyroscope();
if (gyro.status === "ok") {
  const unit: "deg/s" = gyro.data.gyroscope.unit;
  void unit;
}
const count: number = (await device.api.connection().nativeLog()).count;
void count;
// @ts-expect-error Native contact states are not a decoded event protocol.
device.getEvents();
// @ts-expect-error One canonical native tools location.
device.specific;
const diagnostic = createHealthApi({
  d: brainAccessLslDevice(
    {
      uid: "observed",
      sourceId: "session-id",
      eeg: ["Fp1"],
      outputMode: "test_signal",
    },
    { connect: () => c },
  ),
}).device("d");
const test = await diagnostic.getEeg();
if (test.status === "ok") {
  const mode: "test_signal" = test.data.eeg.outputMode;
  void mode;
}
// @ts-expect-error No motion getter without an explicit layout.
diagnostic.getAccelerometer();
declare const mode: BrainAccessOutputMode;
const dynamic = createHealthApi({
  d: brainAccessLslDevice(
    { uid: "x", sourceId: "x", eeg: ["x"], outputMode: mode },
    { connect: () => c },
  ),
}).device("d");
const maybe = await dynamic.getEeg();
if (maybe.status === "ok") {
  const mode: "normal" | "test_signal" = maybe.data.eeg.outputMode;
  // @ts-expect-error A dynamically selected mode cannot promise normal EEG.
  const normal: "normal" = maybe.data.eeg.outputMode;
  void [mode, normal];
}
