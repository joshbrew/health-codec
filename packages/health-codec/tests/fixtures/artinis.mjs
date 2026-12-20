// Original structural vectors;not vendor recordings,default labels or firmware layouts.
export const source = {
  targetUserId: "allowed-person",
  connectionId: "observed-artinis",
  deviceId: "host-declared-device",
  transport: "lsl",
};
export function descriptor() {
  return {
    id: "observed-uid",
    kind: "lsl",
    name: "Observed custom publisher",
    sampleRateHz: 12.5,
    clockId: "native-optical-clock",
    channels: [
      { key: "hbo", unit: "uM", label: "custom O2 trace" },
      { key: "aux", unit: "counts", label: "custom auxiliary" },
    ],
    metadata: {
      uid: "observed-uid",
      sourceId: "observed-native-source",
      type: "observed-type",
      format: "double64",
      libraryVersion: 117,
      xml: "<desc><unchanged>Zoë 東京 &amp; native</unchanged></desc>",
    },
  };
}
export function config() {
  return {
    uid: "observed-uid",
    channels: [
      {
        key: "hbo",
        quantity: "oxyHemoglobin",
        unit: "uM",
        sourceId: "S1",
        detectorId: "D1",
      },
    ],
    publisher: {
      software: "OxySoft",
      version: "host-declared-version",
      descriptor: descriptor(),
    },
  };
}
export function batch() {
  return {
    source,
    streamId: "observed-uid",
    sequence: 0,
    sampleRateHz: 12.5,
    clockId: "native-optical-clock",
    timestamps: new Float64Array([100.25, 100.5]),
    channels: [
      {
        key: "hbo",
        unit: "uM",
        label: "custom O2 trace",
        values: new Float64Array([0, -1.25]),
      },
      {
        key: "aux",
        unit: "counts",
        label: "custom auxiliary",
        values: new Float64Array([NaN, Infinity]),
      },
    ],
    native: {
      bufferedSamples: 0,
      capacitySamples: 128,
      atCapacity: false,
      droppedSamples: null,
    },
  };
}
export function fixture({ desc = descriptor(), raw = batch(), ready } = {}) {
  let closes = 0,
    reads = 0;
  const connection = {
    source,
    ready: ready ?? Promise.resolve({ descriptors: [desc] }),
    get closed() {
      return closes > 0;
    },
    async read() {
      reads++;
      return raw;
    },
    async close() {
      closes++;
      return { forced: false };
    },
    async clockCorrection() {
      return { offsetSeconds: 0.125 };
    },
  };
  return { connection, raw, desc, reads: () => reads, closes: () => closes };
}
