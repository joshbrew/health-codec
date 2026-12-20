// Original synthetic observed LSL vectors;not vendor recordings/firmware contracts.
export const uid = "observed-optical-test-uid";
export const source = {
  targetUserId: "permitted-person",
  connectionId: "optical-test",
  deviceId: "declared-headset",
  transport: "lsl",
};
export const config = () => ({
  uid,
  model: "nirsit-lite-adult",
  channels: [
    {
      key: "native:hbo",
      quantity: "oxyHemoglobin",
      unit: "mM",
      physicalChannel: 1,
    },
    {
      key: "native:short",
      quantity: "intensity",
      unit: "counts",
      physicalChannel: 16,
      wavelengthNm: 780,
    },
  ],
});
export const descriptor = () => ({
  id: uid,
  kind: "lsl",
  name: "Synthetic observed source",
  sampleRateHz: 8,
  clockId: "native-optical-clock",
  channels: [
    { key: "native:hbo", unit: "mM", label: "unchanged-label" },
    { key: "native:short", unit: "counts", label: "short-native-label" },
    { key: "native:marker", unit: "code", label: "native marker" },
  ],
  metadata: {
    uid,
    sourceId: "native-publisher",
    type: "host-observed",
    format: "double64",
    libraryVersion: 117,
    xml: "<desc><original>Zoë 東京</original></desc>",
  },
});
export const batch = () => ({
  source,
  streamId: uid,
  sequence: 0,
  sampleRateHz: 8,
  clockId: "native-optical-clock",
  timestamps: new Float64Array([7.25, 7.4]),
  channels: [
    { key: "native:hbo", unit: "mM", values: new Float64Array([0, -1.25]) },
    {
      key: "native:short",
      unit: "counts",
      values: new Float64Array([NaN, 65535]),
    },
    { key: "native:marker", unit: "code", values: new Float64Array([0, 9]) },
  ],
  native: {
    bufferedSamples: 0,
    capacitySamples: 128,
    atCapacity: false,
    droppedSamples: null,
  },
});
export function connection(options = {}) {
  let closes = 0,
    reads = 0;
  const raw = options.raw ?? batch(),
    desc = options.descriptor ?? descriptor();
  const c = {
    source,
    ready: Promise.resolve({ descriptors: [desc] }),
    get closed() {
      return closes > 0;
    },
    read: async () => {
      reads++;
      return raw;
    },
    close: async () => {
      closes++;
      return { forced: false };
    },
    clockCorrection: async () => ({ offsetSeconds: 0.125 }),
  };
  return { c, raw, desc, closes: () => closes, reads: () => reads };
}
