/** Original synthetic host-pinned layout,not a vendor recording or universal SMARTING schema. */
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "smarting-lsl",
  deviceId: "board",
  transport: "lsl",
};
/** Observed synthetic marker outlet;the int32 option is interoperability,not claimed vendor-native encoding. */
export function markerFixture(format = "string", xmlRows = true) {
  const channels = [{ key: "channel:0", label: "Code", unit: "unknown" }];
  const config = {
    uid: `observed-smarting-marker-${format}`,
    sourceId: `selected-publisher-${format}`,
    name: "Chosen marker publisher",
    type: "Markers",
    sampleRateHz: 0,
    format,
    channels: channels.map((c) => ({ ...c })),
  };
  const descriptor = {
    id: config.uid,
    kind: "lsl",
    name: config.name,
    sampleRateHz: 0,
    clockId: `lsl-source:${config.uid}`,
    channels,
    metadata: {
      uid: config.uid,
      sourceId: config.sourceId,
      type: "Markers",
      format,
      libraryVersion: 11707,
      xml: `<info><name>${config.name}</name><type>Markers</type><channel_count>1</channel_count><nominal_srate>0</nominal_srate><channel_format>${format}</channel_format><source_id>${config.sourceId}</source_id><uid>${config.uid}</uid><desc>${xmlRows ? "<channels><channel><label>Code</label><unit>unknown</unit></channel></channels>" : ""}<native_extension>opaque-marker-text</native_extension></desc></info>`,
    },
  };
  return { config, descriptor };
}
export const markerStrings = ["", "0", "0", " 01 ", "α\0🙂", '{"x":1}'];
export const markerIntegers = [0, 16777217, -2147483648, 2147483647, 9, 9];
export function markerBatch(d, sequence = 0) {
  return {
    source: { ...source },
    streamId: d.id,
    sequence,
    sampleRateHz: 0,
    clockId: d.clockId,
    timestamps: Float64Array.of(15.5, 15.25, 15.25, 14, 14, 14),
    channels: d.channels.map((c) => ({
      ...c,
      values:
        d.metadata.format === "string"
          ? markerStrings.slice()
          : Int32Array.from(markerIntegers),
    })),
    native: {
      bufferedSamples: 0,
      capacitySamples: 128,
      atCapacity: false,
      droppedSamples: null,
    },
  };
}
export function fixture(format = "float32", xmlRows = true) {
  const channels = Array.from({ length: 12 }, (_, i) => ({
    key: `channel:${i}`,
    label: `Native${i}`,
    unit:
      i < 2 ? "uV" : i < 5 ? "dps" : i < 8 ? "g" : i < 11 ? "uT" : "unknown",
  }));
  const config = {
    uid: "observed-smarting",
    sourceId: "host-observed-source",
    name: "Synthetic mixed numeric outlet",
    type: "EEG",
    sampleRateHz: 500,
    format,
    channels: channels.map((c) => ({ ...c })),
    eeg: { rows: ["channel:1", "channel:0"], unit: "uV" },
    gyroscope: { x: "channel:4", y: "channel:2", z: "channel:3", unit: "dps" },
    accelerometer: {
      x: "channel:5",
      y: "channel:6",
      z: "channel:7",
      unit: "g",
    },
    magnetometer: {
      x: "channel:8",
      y: "channel:9",
      z: "channel:10",
      unit: "uT",
    },
  };
  const descriptor = {
    id: config.uid,
    kind: "lsl",
    name: config.name,
    sampleRateHz: 500,
    clockId: `lsl-source:${config.uid}`,
    channels,
    metadata: {
      uid: config.uid,
      sourceId: config.sourceId,
      type: config.type,
      format,
      libraryVersion: 11707,
      xml: `<info><name>${config.name}</name><type>EEG</type><channel_count>12</channel_count><nominal_srate>500</nominal_srate><channel_format>${format}</channel_format><source_id>${config.sourceId}</source_id><uid>${config.uid}</uid><desc>${xmlRows ? `<channels>${channels.map((c) => `<channel><label>${c.label}</label><unit>${c.unit}</unit></channel>`).join("")}</channels>` : ""}<native_extension>preserve-original</native_extension></desc></info>`,
    },
  };
  return { config, descriptor };
}
export function batch(d, sequence = 0) {
  const ArrayType =
    d.metadata.format === "double64" ? Float64Array : Float32Array;
  return {
    source: { ...source },
    streamId: d.id,
    sequence,
    sampleRateHz: d.sampleRateHz,
    clockId: d.clockId,
    timestamps: Float64Array.of(15.5, 15.25, 15.25),
    channels: d.channels.map((c, i) => ({
      ...c,
      values: ArrayType.of(16777217 + i, NaN, -Infinity),
    })),
    native: {
      bufferedSamples: 3,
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
    return this.batches.shift() ?? null;
  }
  async close() {
    this.closed = true;
    this.closeCalls++;
    return { forced: false };
  }
  async clockCorrection() {
    return { offsetSeconds: 0.25, sourceClockId: "original" };
  }
}
