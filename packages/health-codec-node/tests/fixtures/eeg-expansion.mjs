import { readFileSync } from "node:fs";
import { brainFlowProfiles } from "health-codec-node/profiles";
export const audit = JSON.parse(
  readFileSync(
    new URL("./eeg-expansion/brainflow-5.23.0.json", import.meta.url),
    "utf8",
  ),
);
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "eeg-expansion",
  deviceId: "synthetic-only",
  transport: "brainflow",
};
export const ids = [
  "ironbci-32",
  "neuropawn-knight",
  "neuropawn-knight-imu",
  "biolistener",
];
export function descriptors(
  id,
  presets = Object.keys(audit.boards[brainFlowProfiles[id].boardId]).map(
    Number,
  ),
) {
  const spec = brainFlowProfiles[id];
  return presets.map((preset) => {
    const description = structuredClone(audit.boards[spec.boardId][preset]);
    return {
      id: `brainflow:${preset}`,
      kind: "brainflow",
      name: description.name,
      sampleRateHz: description.sampling_rate,
      clockId: `fixture:${id}:${preset}`,
      channels: Array.from({ length: description.num_rows }, (_, row) => ({
        key: `row:${row}`,
        label: `Row ${row}`,
        unit: "unknown",
      })),
      metadata: {
        boardId: spec.boardId,
        metadataBoard: spec.boardId,
        preset,
        timestampRow: description.timestamp_channel,
        libraryVersion: "5.23.0",
        description,
        samplingRate: {
          source: "native-session-integer",
          reportedHz: description.sampling_rate,
          descriptorHz: description.sampling_rate,
        },
      },
    };
  });
}
export function fakeSession(id, mutate = () => {}) {
  const ds = descriptors(id);
  mutate(ds);
  const inputs = [],
    calls = [];
  const session = {
    closed: false,
    ready: Promise.resolve({ descriptors: ds }),
    async read(preset) {
      calls.push(preset);
      const d = ds.find((d) => d.metadata.preset === preset);
      return {
        source,
        streamId: d.id,
        sequence: calls.length - 1,
        sampleRateHz: d.sampleRateHz,
        clockId: d.clockId,
        timestamps: Float64Array.of(
          1700000000,
          1700000000 + 1 / d.sampleRateHz,
        ),
        channels: d.channels.map((c, row) => ({
          ...c,
          values: Float64Array.of(row, row + 0.5),
        })),
        native: {
          capacitySamples: 128,
          bufferedSamples: 0,
          atCapacity: false,
          droppedSamples: null,
        },
      };
    },
    async insertMarker() {
      return { inserted: true };
    },
    async close() {
      this.closed = true;
      return { forced: false };
    },
  };
  return {
    session,
    inputs,
    calls,
    descriptors: ds,
    createSession(options) {
      inputs.push(options);
      return session;
    },
  };
}
