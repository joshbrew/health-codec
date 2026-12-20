import { createHealthApi } from "../dist/api/index.js";
import {
  smartingLslSourceDevice,
  type SmartingLslConfig,
  type SmartingLslConnection,
} from "../dist/local/smarting.js";
import {
  smartingLslMarkerSourceDevice,
  type SmartingLslMarkerConfig,
} from "../dist/local/smarting.js";
declare const base: Omit<SmartingLslConfig, "format" | "eeg" | "gyroscope">;
declare const connect: (
  _: Record<string, never>,
  signal: AbortSignal,
) => SmartingLslConnection & {
  clockCorrection(): Promise<{ offsetSeconds: number }>;
};
const api = createHealthApi({
  board: smartingLslSourceDevice(
    {
      ...base,
      format: "double64",
      eeg: { rows: ["channel:0"], unit: "uV" },
      gyroscope: {
        x: "channel:1",
        y: "channel:2",
        z: "channel:3",
        unit: "dps",
      },
    },
    { connect },
  ),
  raw: smartingLslSourceDevice({ ...base, format: "float32" }, { connect }),
});
const reading = await api.device("board").getEeg();
if (reading.status === "ok") {
  const words: Float64Array = reading.data.eeg.channels[0].values;
  const raw: Float64Array = reading.raw.batch.channels[0].values;
  void [words, raw];
}
const motion = await api.device("board").getGyroscope();
if (motion.status === "ok") {
  const axis: Float64Array = motion.data.gyroscope.x;
  void axis;
}
const raw = await api.device("raw").getProfile();
if (raw.status === "ok") {
  const words: Float32Array = raw.data.profile.channels[0].values;
  void words;
}
const correction: Promise<{ offsetSeconds: number }> = api
  .device("board")
  .api.connection()
  .clockCorrection();
void correction;
declare const markerBase: Omit<SmartingLslMarkerConfig, "format">;
const markerApi = createHealthApi({
  strings: smartingLslMarkerSourceDevice(
    { ...markerBase, format: "string" },
    { connect },
  ),
  numbers: smartingLslMarkerSourceDevice(
    { ...markerBase, format: "int32" },
    { connect },
  ),
});
const strings = await markerApi.device("strings").getEvents();
if (strings.status === "ok") {
  const code: string = strings.data.events[0].code.value;
  const raw: readonly string[] = strings.raw.batch.channels[0].values;
  void [code, raw];
}
const numbers = await markerApi.device("numbers").getEvents();
if (numbers.status === "ok") {
  const code: number = numbers.data.events[0].code.value;
  const raw: Int32Array = numbers.raw.batch.channels[0].values;
  void [code, raw];
}
// @ts-expect-error Marker outlet has no EEG getter.
markerApi.device("strings").getEeg();
// @ts-expect-error No implicit event schema or marker outlet.
api.device("board").getEvents();
// @ts-expect-error No native SDK commands on the supplied inlet.
api.device("board").api.connection().setSamplingRate(1000);
if (reading.status === "ok") {
  // @ts-expect-error Float64 native data is not float32.
  const narrowed: Float32Array = reading.raw.batch.channels[0].values;
  void narrowed;
}
