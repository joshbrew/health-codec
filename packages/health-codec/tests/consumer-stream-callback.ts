import {
  consumeHealthStream,
  createHealthApi,
  defineHealthDevice,
  healthReady,
  healthReading,
} from "health-codec/api";
const definition = {
  id: "board",
  transport: "file",
  setup: () => healthReady({}),
  api: { nativeFeature: () => true },
  streams: {
    async *ppg() {
      yield healthReading({ red: new Int16Array([1]) });
    },
  },
};
const board = createHealthApi({ board: defineHealthDevice(definition) }).device(
  "board",
);
void consumeHealthStream(board.stream("ppg"), async (reading) => {
  if (reading.status === "ok") {
    const red: Int16Array = reading.data.ppg.red;
    void red;
    // @ts-expect-error Preserve the concrete source shape instead of widening to other sensors.
    reading.data.eeg;
    // @ts-expect-error Raw channels keep their native element type.
    const wrong: Float64Array = reading.raw.red;
    void wrong;
  }
  return false;
});
// @ts-expect-error A callback has a stop decision, not a replacement sample.
void consumeHealthStream(board.stream("ppg"), () => ({ replacement: true }));
