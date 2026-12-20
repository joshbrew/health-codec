export const source = {
  targetUserId: "owner",
  deviceId: "camera",
  connectionId: "test",
  transport: "native",
};
export const streams = [
  {
    sensorIndex: 0,
    stream: "depth",
    format: "Y16",
    width: 2,
    height: 2,
    fps: 30,
  },
];
export function descriptor() {
  return {
    sdk: "v2",
    wrapperVersion: "2.1.3",
    sdkVersion: "2.10.6",
    acquisition: "injected",
    hostByteOrder: "little",
    device: {
      name: "synthetic",
      serial: "FIX",
      uid: "original",
      connectionType: "injected",
      pid: 1,
      vid: 2,
    },
    firmwareVersion: "synthetic",
    hardwareVersion: "synthetic",
    state: 0,
    profiles: [
      {
        selection: streams[0],
        nativeStream: { id: 1, name: "DEPTH_STREAM" },
        nativeFormat: { id: 1, name: "Y16" },
        nativeSensor: { id: 1, name: "DEPTH_SENSOR" },
        video: { intrinsic: null, distortion: null },
        motion: null,
      },
    ],
    extrinsics: [{ from: 0, to: 0, value: null }],
  };
}
export function frame(sequence = 0) {
  return {
    kind: "video",
    sequence,
    profileIndex: 0,
    stream: "depth",
    format: "Y16",
    nativeFrameType: { id: 1, name: "DEPTH_FRAME" },
    frameIndex: 9223372036854775809n,
    deviceTimestampUs: 9223372036854775810n,
    systemTimestampUs: 9223372036854775811n,
    globalTimestampUs: 0,
    metadata: [],
    bytes: Uint8Array.of(0, 1, 2, 3, 250, 251, 4, 5, 6, 7, 252, 253),
    width: 2,
    height: 2,
    pixelType: { id: 0, name: "native" },
    availableBits: 16,
    dataSource: null,
    strideBytes: null,
    rawMetadata: null,
    depthScaleMm: 0.1,
  };
}
export const batch = (...records) => ({
  source,
  records: records.length ? records : [frame()],
});
