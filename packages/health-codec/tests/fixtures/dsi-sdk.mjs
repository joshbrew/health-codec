const text = (s) => {
  const bytes = s === null ? null : new TextEncoder().encode(s);
  return { bytes, utf8: s };
};
export const source = Object.freeze({
  targetUserId: "fixture-owner",
  connectionId: "direct",
  deviceId: "board7",
  transport: "serial",
});
export const metadata = () => ({
  profile: "dsi-c-api-1.13.1-signal",
  apiVersion: "1.13.1",
  source,
  serialNumber: 7,
  port: text("COM_TEST"),
  firmware: text("FW1"),
  info: text("raw\ninfo"),
  montage: text("C3-A2,EMG,TRG"),
  reference: text("A2"),
  factoryReference: text("A1-A2"),
  sampleRateHz: 300,
  sensorCount: 1,
  filterMode: 2,
  acquisitionMode: 1,
  impedanceDriverMode: -1,
  analogResetMode: -1,
  clock: "sdk-callback-packet-seconds-origin-unverified",
  channels: [0, 1, 2].map((i) => ({
    channelIndex: i,
    name: text(["C3", "EMG", "TRG"][i]),
    expression: text(["C3-A2", "BIP1-BIP2", "TRG"][i]),
    isReferentialEeg: i === 0 ? 1 : 0,
    isTrigger: i === 2 ? 1 : 0,
  })),
  sources: [
    {
      sourceIndex: 0,
      name: { bytes: new Uint8Array([255]), utf8: null },
      isTrigger: 0,
      isSensor: 1,
      isReferentialEeg: 1,
      isFactoryReference: 0,
      isCommonModeSignal: 0,
      gain: Infinity,
      dcOffset: -0,
    },
  ],
});
export const chunk = (sequence = 0) => ({
  source,
  sequence,
  receivedTimeNs: 123n,
  sampleCount: 2,
  samples: new Float64Array([
    -0,
    16777217,
    255,
    4294967295,
    3,
    NaN,
    Infinity,
    0,
    -300.5,
    2,
  ]),
  queue: {
    bufferedSamples: 0,
    capacitySamples: 16,
    highWaterSamples: 2,
    observedCallbacks: BigInt(2 + sequence * 2),
    overflowed: false,
  },
});
export function connection(overrides = {}) {
  let sequence = 0;
  return {
    source,
    closed: false,
    ready: Promise.resolve({ metadata: metadata() }),
    read: async () => chunk(sequence++),
    async close() {
      this.closed = true;
      return { forced: false };
    },
    nativeStatus: async () => ({ code: 7 }),
    ...overrides,
  };
}
