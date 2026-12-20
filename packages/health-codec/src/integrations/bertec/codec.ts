import {
  BertecError,
  bertecProfile,
  type BertecProfile,
  type BertecDeviceInfo,
  type BertecBatch,
  type BertecMetadata,
} from "./types.js";
export const bertecLayout = Object.freeze({
  profile: bertecProfile,
  deviceInfoBytes: 616,
  frameHeaderBytes: 8,
  deviceDataBytes: 168,
  channelDataBytes: 132,
  additionalOffset: 136,
  maxChannels: 32,
  maxDevices: 32,
});
export function bertecInteger(value: number, min = 0, max = 0x7fffffff) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new BertecError("input");
  return value;
}
const bytes = (input: Uint8Array, size: number) => {
  if (!(input instanceof Uint8Array) || input.byteLength !== size)
    throw new BertecError("format");
  return input.slice();
};
const profile = (value: BertecProfile) => {
  if (value !== bertecProfile) throw new BertecError("unsupported");
};
/** Pure exact2.57 pack8 little-endian DeviceInfo memory parser. No struct pointers or SDK imports. Text is UTF-8 replacement-decoded;raw retains EEPROM bytes. */
export function decodeBertecDeviceInfo(
  input: Uint8Array,
  options: { readonly profile: BertecProfile; readonly index: number },
): BertecDeviceInfo {
  profile(options.profile);
  bertecInteger(options.index, 0, 31);
  const raw = bytes(input, 616),
    v = new DataView(raw.buffer),
    count = v.getInt32(76, true);
  if (count < 1 || count > 32 || raw[80] > 1 || raw[81] > 1)
    throw new BertecError("format");
  const text = (at: number, size: number) => {
    const data = raw.subarray(at, at + size),
      end = data.indexOf(0);
    return new TextDecoder().decode(end < 0 ? data : data.subarray(0, end));
  };
  return {
    index: options.index,
    firmwareVersion: v.getUint16(0, true),
    protocolMajor: raw[2],
    protocolMinor: raw[3],
    status: v.getInt32(4, true),
    nativeSamplingHz: v.getUint16(8, true),
    hardwareId: v.getUint16(10, true),
    serial: text(12, 32),
    model: text(44, 32),
    channelCount: count,
    has64BitTimestamp: !!raw[80],
    hasAuxSyncPins: !!raw[81],
    dimensionWidthMm: v.getFloat32(84, true),
    dimensionHeightMm: v.getFloat32(88, true),
    offsetXM: v.getFloat32(92, true),
    offsetYM: v.getFloat32(96, true),
    offsetZM: v.getFloat32(100, true),
    channelNames: Array.from({ length: count }, (_, i) =>
      text(104 + i * 16, 16),
    ),
    raw,
  };
}
/** One owned snapshot,per-channel Float32 arrays and exact BigUint64 clocks. Known-size rows only;no reinterpretation of USB,older SDK or callback pointers. */
export function decodeBertecFrames(
  input: Uint8Array,
  metadata: BertecMetadata,
): BertecBatch {
  profile(metadata.profile);
  if (metadata.libraryVersion !== 0x257) throw new BertecError("unsupported");
  const n = metadata.devices.length;
  bertecInteger(n, 1, 32);
  const stride = 8 + 168 * n;
  if (
    !(input instanceof Uint8Array) ||
    !input.length ||
    input.length % stride ||
    input.length / stride > 256
  )
    throw new BertecError("format");
  const raw = input.slice(),
    v = new DataView(raw.buffer),
    rows = raw.length / stride;
  const devices = metadata.devices.map((info, index) => {
    if (
      info.index !== index ||
      info.channelCount < 1 ||
      info.channelCount > 32 ||
      info.channelNames.length !== info.channelCount
    )
      throw new BertecError("format");
    return {
      info,
      rows,
      channels: Array.from({ length: info.channelCount }, (_, i) => ({
        index: i,
        name: info.channelNames[i],
        values: new Float32Array(rows),
        finite: new Uint8Array(rows),
      })),
      timestamps: new BigUint64Array(rows),
      eventCounters: new BigUint64Array(rows),
      frameCounters: new BigUint64Array(rows),
      auxData: new Uint8Array(rows),
      syncData: new Uint8Array(rows),
    };
  });
  for (let row = 0; row < rows; row++) {
    const base = row * stride;
    if (v.getInt32(base, true) !== n) throw new BertecError("format");
    devices.forEach((d, i) => {
      const at = base + 8 + i * 168;
      if (v.getInt32(at, true) !== d.info.channelCount)
        throw new BertecError("format");
      d.channels.forEach((c, j) => {
        c.values[row] = v.getFloat32(at + 4 + j * 4, true);
        c.finite[row] = Number.isFinite(c.values[row]) ? 1 : 0;
      });
      const add = at + 136;
      d.timestamps[row] = v.getBigUint64(add, true);
      d.eventCounters[row] = v.getBigUint64(add + 8, true);
      d.frameCounters[row] = v.getBigUint64(add + 16, true);
      d.auxData[row] = raw[add + 24];
      d.syncData[row] = raw[add + 25];
    });
  }
  return { kind: "samples", rows, devices, raw };
}
/** Pinned exact device set,unique serials and verified raw metadata;does not establish firmware/calibration correctness. */
export function validateBertecMetadata(
  value: BertecMetadata,
  serialNumbers: readonly string[],
): BertecMetadata {
  if (
    !value ||
    value.profile !== bertecProfile ||
    value.libraryVersion !== 0x257 ||
    !Array.isArray(value.devices) ||
    !value.devices.length ||
    value.devices.length > 32 ||
    !Array.isArray(serialNumbers) ||
    serialNumbers.length !== value.devices.length ||
    new Set(serialNumbers).size !== serialNumbers.length
  )
    throw new BertecError("ownership");
  const owned = structuredClone(value),
    serials = new Set<string>();
  const devices = owned.devices.map((d, i) => {
    const decoded = decodeBertecDeviceInfo(d.raw, {
      profile: bertecProfile,
      index: i,
    });
    if (
      decoded.serial !== d.serial ||
      decoded.channelCount !== d.channelCount ||
      decoded.index !== d.index ||
      !serialNumbers.includes(d.serial) ||
      serials.has(d.serial)
    )
      throw new BertecError("ownership");
    serials.add(d.serial);
    if (decoded.status !== 0) throw new BertecError("device", decoded.status);
    return decoded;
  });
  if (
    !owned.control ||
    owned.control.size !== 24 ||
    !owned.settings ||
    !["host-owned", "defined-fields-zero-padding"].includes(
      owned.memorySnapshot,
    )
  )
    throw new BertecError("format");
  for (const key of [
    "syncPinMode",
    "auxPinMode",
    "internalClockSource",
    "deviceFilterBitmask",
  ] as const)
    if (
      !Number.isInteger(owned.control[key]) ||
      owned.control[key] < (key === "deviceFilterBitmask" ? 0 : -2147483648) ||
      owned.control[key] >
        (key === "deviceFilterBitmask" ? 0xffffffff : 2147483647)
    )
      throw new BertecError("format");
  if (!Number.isFinite(owned.control.internalClockFrequency))
    throw new BertecError("format");
  for (const key of [
    "averaging",
    "lowpassFiltering",
    "autozeroEnabled",
    "computedChannelsFlags",
    "maxBufferedFrames",
  ] as const) {
    const n = owned.settings[key];
    if (!Number.isInteger(n) || n < 0 || n > 2147483647)
      throw new BertecError("format");
  }
  return { ...owned, devices };
}
