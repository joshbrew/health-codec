// Original observed-layout vectors,not vendor recordings or a default channel map.
export const source = {
  targetUserId: "authorized-person",
  connectionId: "nirx-proof",
  deviceId: "host-declared-source",
  transport: "lsl",
};
export function descriptor() {
  return {
    id: "observed-nirx-uid",
    kind: "lsl",
    name: "User-selected custom stream name",
    sampleRateHz: 12.5,
    clockId: "original-native-clock",
    channels: [
      { key: "hbo", unit: "uM", label: "custom oxygenated trace" },
      { key: "intensity", unit: "V", label: "custom raw trace" },
      { key: "physiology", unit: "native-count", label: "custom accessory" },
      { key: "flag", unit: "code", label: "custom status" },
    ],
    metadata: {
      uid: "observed-nirx-uid",
      sourceId: "observed-publisher",
      type: "custom-NIRS",
      format: "double64",
      libraryVersion: 117,
      xml: "<desc><original>Zoë 東京</original><opaque>native processing</opaque></desc>",
    },
  };
}
export function config() {
  return {
    uid: "observed-nirx-uid",
    channels: [
      {
        key: "hbo",
        unit: "uM",
        quantity: "oxyHemoglobin",
        qualityKeys: ["flag"],
      },
      { key: "intensity", unit: "V", quantity: "intensity" },
    ],
    publisher: {
      software: "Aurora",
      version: "host-declared-observed-version",
      descriptor: descriptor(),
    },
  };
}
export function batch() {
  return {
    source,
    streamId: "observed-nirx-uid",
    sequence: 0,
    sampleRateHz: 12.5,
    clockId: "original-native-clock",
    timestamps: new Float64Array([100.125, 100.625]),
    channels: descriptor().channels.map((c, i) => ({
      ...c,
      values: new Float64Array(
        i === 0
          ? [0, -1.25]
          : i === 1
            ? [NaN, Infinity]
            : i === 2
              ? [123, 456]
              : [0, 255],
      ),
    })),
    native: {
      bufferedSamples: 16,
      capacitySamples: 16,
      atCapacity: true,
      droppedSamples: null,
    },
  };
}
export function fixture({ desc = descriptor(), raw = batch() } = {}) {
  let reads = 0,
    closes = 0;
  const connection = {
    source,
    ready: Promise.resolve({ descriptors: [desc] }),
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
