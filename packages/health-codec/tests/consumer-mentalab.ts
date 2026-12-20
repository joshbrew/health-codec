import { createHealthApi } from "../dist/api/index.js";
import {
  mentalabLslDevice,
  type MentalabLslConnection,
  type MentalabQuaternion,
} from "../dist/local/mentalab.js";
declare const connection: MentalabLslConnection & {
  nativeLog(): Promise<{ count: number }>;
};
const options = { connect: (_input: Record<string, never>) => connection };
const api = createHealthApi({
  board: mentalabLslDevice(
    {
      kind: "exg",
      uid: "selected",
      deviceName: "Explore_Test",
      sampleRateHz: 250,
      channelNames: ["C3", "C4"],
      eeg: [0],
      emg: [1],
    },
    options,
  ),
  motion: mentalabLslDevice(
    {
      kind: "orientation",
      uid: "motion",
      deviceName: "Explore_Test",
      channelCount: 13,
    },
    options,
  ),
  oldMotion: mentalabLslDevice(
    {
      kind: "orientation",
      uid: "old",
      deviceName: "Explore_Old",
      channelCount: 9,
    },
    options,
  ),
  markers: mentalabLslDevice(
    { kind: "markers", uid: "markers", deviceName: "Explore_Test" },
    options,
  ),
});
const board = api.device("board"),
  r = await board.getEeg();
if (r.status === "ok") {
  const metric: "eeg" = r.data.eeg.metric,
    value: Float32Array = r.raw.batch.channels[0].values,
    kind: "exg" = r.raw.mentalab.kind;
  const unit: "uV" = r.data.eeg.channels[0].unit;
  void [metric, value, kind, unit];
}
await board.getEmg();
// @ts-expect-error No ECG assignment in this registration.
board.getEcg();
// @ts-expect-error Markers are a separate explicitly selected outlet.
board.getEvents();
// @ts-expect-error Canonical native tools are .api only.
board.specific;
const count: number = (await board.api.connection().nativeLog()).count;
void count;
const motion = await api.device("motion").getMagnetometer();
if (motion.status === "ok") {
  const q: MentalabQuaternion = motion.data.magnetometer.quaternion,
    unit: "mgauss" = motion.data.magnetometer.unit;
  void [q.w, unit];
}
const old = await api.device("oldMotion").getAccelerometer();
if (old.status === "ok") {
  const absent: undefined = old.data.accelerometer.quaternion;
  void absent;
  // @ts-expect-error Nine source rows cannot promise transmitted quaternion data.
  old.data.accelerometer.quaternion.w;
}
const marker = api.device("markers"),
  events = await marker.getEvents();
if (events.status === "ok") {
  const raw: readonly string[] = events.raw.batch.channels[0].values,
    manufacturer: null = events.raw.mentalab.manufacturer;
  const text: string = events.data.events.raw[0].value;
  const done: boolean = events.data.events.done;
  void [raw, manufacturer, text, done];
  // @ts-expect-error String markers remain strings rather than float32 samples.
  const numeric: Float32Array = events.raw.batch.channels[0].values;
  void numeric;
}
// @ts-expect-error No EEG route on a marker outlet.
marker.getEeg();
