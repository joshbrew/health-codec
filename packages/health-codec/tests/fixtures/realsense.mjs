export const source = {
  targetUserId: "owner",
  connectionId: "test",
  deviceId: "camera",
  transport: "native",
};
export const streams = [
  {
    sensorIndex: 0,
    index: 0,
    fps: 30,
    stream: "depth",
    format: "z16",
    width: 2,
    height: 2,
  },
  {
    sensorIndex: 1,
    index: 0,
    fps: 200,
    stream: "accel",
    format: "motion_xyz32f",
  },
];
export function descriptor() {
  return {
    acquisition: "injected",
    serial: "FIX",
    sdkVersion: "2.59.1.11053",
    hostByteOrder: "little",
    deviceInfo: { serial: "FIX" },
    profiles: streams.map((selection, i) => ({
      selection: { ...selection },
      uniqueId: i,
      nativeStream: { id: i, name: selection.stream },
      nativeFormat: { id: i, name: selection.format },
      videoIntrinsics: null,
      motionIntrinsics: null,
    })),
    extrinsics: streams.flatMap((_, from) =>
      streams.map((_, to) => ({ from, to, value: null })),
    ),
  };
}
export function frame(sequence = 0) {
  return {
    kind: "video",
    stream: "depth",
    format: "z16",
    sequence,
    profileIndex: 0,
    frameNumber: 9223372036854775809n,
    timestamp: -0,
    timestampDomain: { id: 0, name: "hardware" },
    metadata: [{ id: 0, name: "native", supported: true, value: -1 }],
    bytes: Uint8Array.from({ length: 12 }, (_, i) => i),
    width: 2,
    height: 2,
    stride: 6,
    bitsPerPixel: 16,
    depthUnits: 0.001,
  };
}
export const batch = (...records) => ({
  source: { ...source },
  records: records.length ? records : [frame()],
});
