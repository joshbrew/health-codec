export const source = {
  targetUserId: "owner",
  connectionId: "native-session",
  deviceId: "selected-sdk-device",
  transport: "native",
};
export function metadata(extra = {}) {
  const ids = [
    0, 1, 2, 513, 1025, 1537, 2049, 2497, 2498, 2499, 2561, 2562, 2563, 2625,
    65535,
  ];
  const dtypes = [
    "size_t",
    "float32",
    "float64",
    "uint8",
    "float32",
    "uint8",
    "uint8",
    "float64",
    "float32",
    "float32",
    "float32",
    "float32",
    "float32",
    "uint8",
    "float64",
  ];
  return {
    profile: "brainaccess-python-3.6.1",
    source: { ...source },
    deviceName: "BA MAXI 034",
    sdkVersion: "3.6.1",
    coreVersion: { major: 3, minor: 6, patch: 1 },
    sizeTBits: 64,
    deviceInfo: {
      model: 2,
      hardwareVersion: { major: 3, minor: 0, patch: 0 },
      firmwareVersion: { major: 1, minor: 2, patch: 3 },
      serialNumber: 18446744073709551615n,
      samplesPerPacket: 4,
    },
    features: {
      accelerometer: true,
      gyroscope: true,
      bipolar: false,
      electrodeCount: 32,
    },
    sampleRateHz: 250,
    measurementMode: "voltage",
    channels: ids.map((channelId, index) => ({
      channelId,
      index,
      dtype: dtypes[index],
      label: index === 1 || index === 2 ? "same-label" : "channel-" + channelId,
    })),
    ...extra,
  };
}
export function chunk(meta = metadata(), extra = {}) {
  const rows = meta.channels.map((c) => {
    if (c.dtype === "size_t")
      return meta.sizeTBits === 64
        ? BigUint64Array.of(18446744073709551615n, 0n, 0n, 2n)
        : Uint32Array.of(4294967295, 0, 0, 2);
    if (c.dtype === "uint8")
      return Uint8Array.of(0, 1, c.channelId === 2049 ? 255 : 0, 1);
    const C = c.dtype === "float32" ? Float32Array : Float64Array;
    return c.channelId === 1025
      ? C.of(1, 0, 1, 0)
      : C.of(-0, NaN, Infinity, c.channelId === 2 ? Number.MIN_VALUE : 1.25);
  });
  return {
    source: { ...source },
    sequence: 0,
    sampleCount: 4,
    receivedTimeNs: 1234567890123456789n,
    rows,
    ...extra,
  };
}
export function connection(meta = metadata(), parts = [chunk(meta)]) {
  let closed = false,
    reads = 0,
    closes = 0;
  return {
    source: { ...source },
    ready: Promise.resolve({ metadata: meta }),
    get closed() {
      return closed;
    },
    get reads() {
      return reads;
    },
    get closes() {
      return closes;
    },
    async read() {
      reads++;
      const next = parts.shift();
      if (next instanceof Error) throw next;
      return next ?? null;
    },
    diagnostics() {
      return { native: "preserved" };
    },
    async close() {
      closes++;
      closed = true;
      return { forced: false, nativeStopped: false };
    },
  };
}
