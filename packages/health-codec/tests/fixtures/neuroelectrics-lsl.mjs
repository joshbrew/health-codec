export const source = {
  targetUserId: "fixture-owner",
  connectionId: "nic-lsl",
  deviceId: "board",
  transport: "lsl",
};
const profiles = {
  eeg: ["EEG", 500, 8, "float32", "microvolts"],
  accelerometer: ["Accelerometer", 100, 3, "float32", "unknown"],
  events: ["Markers", 0, 1, "int32", "unknown"],
  quality: ["Quality", 1, 8, "float32", "unknown"],
};
export function fixture(kind = "eeg", rows = "full") {
  const [type, rate, count, format, unit] = profiles[kind],
    uid = `fixture-${kind}`,
    sourceId = `operator-observed-${kind}`;
  const channels = Array.from({ length: count }, (_, i) => ({
    key: `channel:${i}`,
    label: `Row${i + 1}`,
    unit,
  }));
  const config = {
    kind,
    uid,
    sourceId,
    unit:
      kind === "eeg"
        ? "microvolts"
        : kind === "accelerometer"
          ? "mg"
          : kind === "events"
            ? "code"
            : "device-native",
    channels: channels.map((c) => ({ ...c })),
    ...(kind === "accelerometer"
      ? { axes: { x: "channel:2", y: "channel:0", z: "channel:1" } }
      : {}),
  };
  const descriptor = {
    id: uid,
    kind: "lsl",
    name: `Original NIC ${kind}`,
    sampleRateHz: rate,
    clockId: `lsl-source:${uid}`,
    channels,
    metadata: {
      uid,
      sourceId,
      type,
      format,
      libraryVersion: 11707,
      xml: `<info><name>Original NIC ${kind}</name><type>${type}</type><channel_count>${count}</channel_count><nominal_srate>${rate}</nominal_srate><channel_format>${format}</channel_format><source_id>${sourceId}</source_id><uid>${uid}</uid><desc>${rows === "absent" ? "" : `<channels>${channels.map((c) => `<channel><label>${c.label}</label>${rows === "labels" ? "" : `<unit>${c.unit}</unit>`}</channel>`).join("")}</channels>`}<unknown>preserve-extension</unknown></desc></info>`,
    },
  };
  return { config, descriptor };
}
export function batch(d, sequence = 0) {
  return {
    source: { ...source },
    streamId: d.id,
    sequence,
    sampleRateHz: d.sampleRateHz,
    clockId: d.clockId,
    timestamps: Float64Array.of(12.5, 12.4, 12.4),
    channels: d.channels.map((c, i) => ({
      ...c,
      values:
        d.metadata.format === "int32"
          ? Int32Array.of(16777217, 0, -2147483648)
          : Float32Array.of(1.25 + i, NaN, Infinity),
    })),
    native: {
      bufferedSamples: 0,
      capacitySamples: 128,
      atCapacity: false,
      droppedSamples: null,
    },
  };
}
export class Connection {
  closed = false;
  pulls = 0;
  closeCalls = 0;
  constructor(d, batches = [batch(d)]) {
    this.ready = Promise.resolve({ descriptors: [d] });
    this.source = { ...source };
    this.batches = batches;
  }
  async read() {
    this.pulls++;
    return this.batches.length ? this.batches.shift() : null;
  }
  async close() {
    this.closed = true;
    this.closeCalls++;
    return { forced: false };
  }
  async clockCorrection() {
    return { offsetSeconds: 0.125 };
  }
}
