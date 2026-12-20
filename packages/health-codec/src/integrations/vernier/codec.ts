import {
  GoDirectError,
  type GoDirectCommand,
  type GoDirectCommands,
  type GoDirectPacket,
  type GoDirectFrame,
  type GoDirectReply,
  type GoDirectReplyData,
  type GoDirectMeasurements,
  type GoDirectSensorInfo,
} from "./types.js";
export const goDirectProtocol = {
  service: "d91714ef-28b9-4f91-ba16-f0d9a604f112",
  command: "f4bf14a6-c7d5-4b6d-8aa8-df1a7c83adcb",
  response: "b41e6675-a329-40e0-aa01-44d2f444babe",
  vendorId: 0x08f7,
  productId: 0x0010,
} as const;
export const goDirectCommands = {
  getStatus: 0x10,
  startMeasurements: 0x18,
  stopMeasurements: 0x19,
  initialize: 0x1a,
  setPeriod: 0x1b,
  getSensorInfo: 0x50,
  getAvailableSensors: 0x51,
  disconnect: 0x54,
  getInfo: 0x55,
  getDefaultSensors: 0x56,
} as const;
export const goDirectInteger = (n: number, min = 0, max = 0xffffffff) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new GoDirectError("input");
  return n;
};
export function goDirectBytes(
  input: Uint8Array,
  max = 65536,
): Uint8Array<ArrayBuffer> {
  if (
    !(input instanceof Uint8Array) ||
    input.byteLength > max ||
    (typeof SharedArrayBuffer !== "undefined" &&
      input.buffer instanceof SharedArrayBuffer)
  )
    throw new GoDirectError("input");
  return new Uint8Array(input);
}
export function goDirectChannels(mask: number): number[] {
  goDirectInteger(mask);
  const out: number[] = [];
  for (let i = 0; i < 32; i++) if ((mask >>> i) & 1) out.push(i);
  return out;
}
export function goDirectMask(channels: readonly number[]) {
  if (
    !Array.isArray(channels) ||
    !channels.length ||
    channels.length > 32 ||
    new Set(channels).size !== channels.length
  )
    throw new GoDirectError("input");
  let mask = 0;
  for (const c of channels) {
    goDirectInteger(c, 0, 31);
    mask = (mask | (2 ** c)) >>> 0;
  }
  return mask;
}
/** Explicit command arguments;period is uint32 microseconds. Counter is supplied by one owning session. */
export function encodeGoDirectCommand<K extends GoDirectCommand>(
  key: K,
  input: GoDirectCommands[K],
  counter: number,
): Uint8Array {
  if (
    !Object.hasOwn(goDirectCommands, key) ||
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  )
    throw new GoDirectError("input");
  goDirectInteger(counter, 0, 255);
  const fields =
    key === "getSensorInfo"
      ? ["channel"]
      : key === "setPeriod"
        ? ["periodUs"]
        : key === "startMeasurements"
          ? ["channels"]
          : [];
  if (
    Object.keys(input).some((k) => !fields.includes(k)) ||
    fields.some((k) => !Object.hasOwn(input, k))
  )
    throw new GoDirectError("input");
  let data: number[];
  switch (key) {
    case "initialize":
      data = [
        0x1a, 0xa5, 0x4a, 6, 0x49, 7, 0x48, 8, 0x47, 9, 0x46, 10, 0x45, 11,
        0x44, 12, 0x43, 13, 0x42, 14, 0x41,
      ];
      break;
    case "startMeasurements": {
      const mask = goDirectMask(
        (input as GoDirectCommands["startMeasurements"]).channels,
      );
      data = [
        0x18,
        255,
        1,
        mask & 255,
        (mask >>> 8) & 255,
        (mask >>> 16) & 255,
        (mask >>> 24) & 255,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
      ];
      break;
    }
    case "stopMeasurements":
      data = [0x19, 255, 0, 255, 255, 255, 255];
      break;
    case "setPeriod": {
      const p = goDirectInteger(
        (input as GoDirectCommands["setPeriod"]).periodUs,
        1,
      );
      data = [
        0x1b,
        255,
        0,
        p & 255,
        (p >>> 8) & 255,
        (p >>> 16) & 255,
        (p >>> 24) & 255,
        0,
        0,
        0,
        0,
      ];
      break;
    }
    case "getSensorInfo":
      data = [
        0x50,
        goDirectInteger(
          (input as GoDirectCommands["getSensorInfo"]).channel,
          0,
          31,
        ),
      ];
      break;
    default:
      data = [goDirectCommands[key]];
  }
  const out = Uint8Array.of(0x58, data.length + 4, counter, 0, ...data);
  out[3] = out.reduce((sum, n) => sum + n, 0) & 255;
  return out;
}
/** Full framed response. Incoming checksum semantics are not asserted by the pinned references;the entire header is retained. */
export function decodeGoDirectPacket(input: Uint8Array): GoDirectPacket {
  const raw = goDirectBytes(input, 255);
  if (raw.length < 5 || raw[1] !== raw.length)
    throw new GoDirectError("format");
  const v = new DataView(raw.buffer),
    header = raw.slice(0, 4);
  if (raw[0] !== 0x20) {
    if (raw.length < 6) throw new GoDirectError("format");
    return {
      kind: "response",
      raw,
      header,
      command: raw[4],
      counter: raw[5],
      payload: raw.slice(6),
    };
  }
  const type = raw[4];
  let mask: number,
    count: number,
    offset: number,
    int = false;
  if (type === 6 || type === 7) {
    const wide = type === 7;
    if (raw.length < (wide ? 11 : 9)) throw new GoDirectError("format");
    mask = wide ? v.getUint32(5, true) : v.getUint16(5, true);
    count = raw[wide ? 9 : 7];
    offset = wide ? 11 : 9;
  } else if (type === 8 || type === 9 || type === 10 || type === 11) {
    if (raw.length < 8 || raw[6] > 31) throw new GoDirectError("format");
    mask = 2 ** raw[6];
    count = raw[7];
    offset = 8;
    int = type === 9 || type === 11;
  } else
    return {
      kind: "notice",
      raw,
      header,
      measurementType: type,
      name:
        type === 12
          ? "start-time"
          : type === 13
            ? "dropped"
            : type === 14
              ? "period"
              : "unknown",
      payload: raw.slice(5),
    };
  const ids = goDirectChannels(mask);
  if (!ids.length || raw.length !== offset + ids.length * count * 4)
    throw new GoDirectError("format");
  const channels = ids.map((channel, c) => {
    const values = int ? new Int32Array(count) : new Float32Array(count);
    for (let r = 0; r < count; r++) {
      const at = offset + 4 * (r * ids.length + c);
      values[r] = int ? v.getInt32(at, true) : v.getFloat32(at, true);
    }
    return { channel, values };
  });
  return {
    kind: "measurements",
    raw,
    header,
    measurementType: type as GoDirectMeasurements["measurementType"],
    channelMask: mask >>> 0,
    rowCount: count,
    opaquePrefix: raw.slice(5, offset),
    channels,
    clock: { kind: "unspecified" },
  } as GoDirectMeasurements;
}
/** Bounded incremental frame assembly. O(total bytes),255-byte scratch,no per-fragment concatenation;does not guess resynchronization after corruption. */
export function createGoDirectDecoder() {
  const scratch = new Uint8Array(255);
  let used = 0,
    target = 2,
    failed = false;
  return {
    feed(input: Uint8Array, emit: (packet: GoDirectPacket) => void) {
      if (failed) throw new GoDirectError("closed");
      const bytes = goDirectBytes(input);
      try {
        let pos = 0;
        while (pos < bytes.length) {
          const n = Math.min(target - used, bytes.length - pos);
          scratch.set(bytes.subarray(pos, pos + n), used);
          used += n;
          pos += n;
          if (used < target) continue;
          if (target === 2) {
            target = scratch[1];
            if (target < 5) throw new GoDirectError("format");
          }
          if (used === target) {
            const packet = decodeGoDirectPacket(scratch.subarray(0, target));
            used = 0;
            target = 2;
            emit(packet);
          }
        }
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    finish() {
      if (used) throw new GoDirectError("format");
    },
    get pendingBytes() {
      return used;
    },
    pendingFrame() {
      return scratch.slice(0, used);
    },
  };
}
const decoder = new TextDecoder("utf-8", { fatal: true });
function text(bytes: Uint8Array) {
  try {
    const end = bytes.indexOf(0);
    return decoder.decode(end < 0 ? bytes : bytes.subarray(0, end));
  } catch {
    throw new GoDirectError("format");
  }
}
/** All source-defined metadata fields,including uint64 period and native spare/enum values;trailing contract extensions fail explicitly. */
export function decodeGoDirectReply<K extends GoDirectCommand>(
  key: K,
  frame: GoDirectFrame,
): GoDirectReply<K> {
  if (frame.command !== goDirectCommands[key])
    throw new GoDirectError("format");
  const p = frame.payload,
    v = new DataView(p.buffer, p.byteOffset, p.byteLength),
    exact = (n: number) => {
      if (p.length !== n) throw new GoDirectError("format");
    },
    fw = (n: number) => ({
      major: p[n],
      minor: p[n + 1],
      build: v.getUint16(n + 2, true),
    });
  let data: GoDirectReplyData[GoDirectCommand];
  switch (key) {
    case "getStatus":
      exact(12);
      data = {
        status: p[0],
        spare: p[1],
        primary: fw(2),
        secondary: fw(6),
        batteryPercent: p[10],
        chargingState: p[11],
      };
      break;
    case "getInfo":
      exact(152);
      data = {
        orderCode: text(p.subarray(0, 16)),
        serialNumber: text(p.subarray(16, 32)),
        name: text(p.subarray(32, 64)),
        manufacturerId: v.getUint16(64, true),
        manufactured: { year: v.getUint16(66, true), month: p[68], day: p[69] },
        primary: fw(70),
        secondary: fw(74),
        bleAddressBytes: p.slice(78, 84),
        nonvolatileBytes: v.getUint32(84, true),
        description: text(p.subarray(88, 152)),
      };
      break;
    case "getAvailableSensors":
    case "getDefaultSensors": {
      exact(4);
      const mask = v.getUint32(0, true);
      data = { mask, channels: goDirectChannels(mask) };
      break;
    }
    case "getSensorInfo": {
      exact(148);
      data = {
        channel: p[0],
        spare: p[1],
        sensorId: v.getUint32(2, true),
        numericType: p[6],
        samplingMode: p[7],
        name: text(p.subarray(8, 68)),
        unit: text(p.subarray(68, 100)),
        uncertainty: v.getFloat64(100, true),
        minValue: v.getFloat64(108, true),
        maxValue: v.getFloat64(116, true),
        minPeriodUs: v.getUint32(124, true),
        maxPeriodUs: v.getBigUint64(128, true),
        typicalPeriodUs: v.getUint32(136, true),
        granularityUs: v.getUint32(140, true),
        mutualExclusionMask: v.getUint32(144, true),
      } satisfies GoDirectSensorInfo;
      break;
    }
    case "startMeasurements":
    case "stopMeasurements":
      if (!p.length) throw new GoDirectError("format");
      data = { status: p[0] };
      break;
    default:
      data = { rawPayload: p.slice() };
  }
  return { command: key, frame, data } as GoDirectReply<K>;
}
