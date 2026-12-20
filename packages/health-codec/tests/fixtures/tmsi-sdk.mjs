export const source = {
  targetUserId: "owner",
  connectionId: "sdk-session",
  deviceId: "selected-tmsi",
  transport: "native",
};
export function channel(channelIndex, channelType = 1, extra = {}) {
  return {
    channelIndex,
    name: channelIndex < 2 ? "same-label" : "row-" + channelIndex,
    unit: channelType === 1 ? "µV" : "-",
    channelType,
    format: channelType === 5 || channelType === 6 ? 32 : 16,
    exponent: channelType === 1 ? -6 : 0,
    channelDivider: 0,
    impedanceDivider: -1,
    sampleRateHz: channelIndex === 1 ? 1000 : 2000,
    bandwidth: 0,
    reference: 0,
    ...extra,
  };
}
export function metadata(extra = {}) {
  return {
    profile: "tmsi-python-5.3.0.0-sample-data",
    source: { ...source },
    serialNumber: 4294967295,
    model: "saga",
    mode: "signal",
    acquisition: "unknown",
    sampleSetRateHz: 2000,
    channels: [
      channel(0),
      channel(1, 2, { unit: "mV" }),
      channel(12, 5),
      channel(15, 6),
      channel(100, 65535),
    ],
    ...extra,
  };
}
export function chunk(meta = metadata(), extra = {}) {
  const width =
      meta.channels.length *
      (meta.model === "apex" && meta.mode === "impedance" ? 2 : 1),
    count = 4,
    samples = new Float64Array(width * count);
  for (let i = 0; i < count; i++)
    for (let j = 0; j < width; j++)
      samples[i * width + j] =
        j === 3
          ? [4294967295, 0, 0, 16777217][i]
          : i === 3
            ? Number.MIN_VALUE + j
            : [-0, NaN, Infinity][i];
  return {
    source: { ...meta.source },
    sequence: 0,
    receivedTimeNs: 1234567890123456789n,
    sampleData: {
      num_sample_sets: count,
      num_samples_per_sample_set: width,
      samples,
    },
    ...extra,
  };
}
export function connection(meta = metadata(), parts = [chunk(meta)]) {
  let closed = false,
    reads = 0,
    closes = 0;
  return {
    source: { ...meta.source },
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
      return { native: "retained" };
    },
    async close() {
      closes++;
      closed = true;
      return { forced: false, deviceStopped: false };
    },
  };
}
