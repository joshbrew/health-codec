import {
  MentalabWireError,
  type MentalabWireConfig,
  type MentalabWirePacket,
  type MentalabWireInfo,
  type MentalabWireDiagnostics,
  type MentalabWireExg,
} from "./types.js";

export function mwObject(v: unknown): Record<string, unknown> {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new MentalabWireError("input");
  const out: Record<string, unknown> = Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    if (
      typeof k !== "string" ||
      ["__proto__", "constructor", "prototype"].includes(k)
    )
      throw new MentalabWireError("input");
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (!d.enumerable || !("value" in d) || d.value === undefined)
      throw new MentalabWireError("input");
    out[k] = d.value;
  }
  return out;
}
export function mwInteger(n: unknown, min: number, max: number): number {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new MentalabWireError("input");
  return n;
}
export function mwBytes(value: unknown): Uint8Array {
  if (
    !(value instanceof Uint8Array) ||
    ["buffer", "byteOffset", "byteLength", "length"].some((k) =>
      Object.hasOwn(value, k),
    )
  )
    throw new MentalabWireError("input");
  const p = Object.getPrototypeOf(Uint8Array.prototype),
    get = (k: string) =>
      Object.getOwnPropertyDescriptor(p, k)!.get!.call(value),
    buffer = get("buffer");
  if (
    !(buffer instanceof ArrayBuffer) ||
    Object.getPrototypeOf(buffer) !== ArrayBuffer.prototype ||
    Object.hasOwn(buffer, "byteLength")
  )
    throw new MentalabWireError("input");
  try {
    return new Uint8Array(buffer, get("byteOffset"), get("byteLength"));
  } catch {
    throw new MentalabWireError("input");
  }
}
export function mentalabWireConfig(input: MentalabWireConfig) {
  const v = mwObject(input);
  if (
    Object.keys(v).some(
      (k) => !["profile", "timestampBytes", "maxPayloadBytes"].includes(k),
    ) ||
    v.profile !== "explorepy-e0263d7" ||
    ![4, 8].includes(v.timestampBytes as number)
  )
    throw new MentalabWireError("input");
  return {
    profile: "explorepy-e0263d7" as const,
    timestampBytes: v.timestampBytes as 4 | 8,
    maxPayloadBytes: mwInteger(v.maxPayloadBytes ?? 550, 12, 550),
  };
}
function utf8(v: Uint8Array): {
  text: string | null;
  utf8: "valid" | "invalid";
} {
  try {
    return {
      text: new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        v,
      ),
      utf8: "valid",
    };
  } catch {
    return { text: null, utf8: "invalid" };
  }
}
export const mentalabExgLayouts = {
  62: [8, 16, "little", 4.5],
  144: [4, 33, "little", 2.4],
  146: [8, 16, "little", 2.4],
  148: [32, 4, "little", 2.4],
  150: [8, 16, "little", 2.4],
  151: [8, 1, "big", 2.4],
  152: [32, 1, "big", 2.4],
  153: [16, 1, "big", 2.4],
  208: [4, 33, "little", 2.4],
  210: [8, 16, "little", 2.4],
} as const;
/** Bounds/header/trailer preflight without signal allocations. Source starts on a packet boundary;corruption is terminal,no silent resynchronization. */
export function mwFrameLength(
  input: Uint8Array,
  offset: number,
  c: ReturnType<typeof mentalabWireConfig>,
): number {
  const header = 4 + c.timestampBytes;
  if (input.length - offset < header) throw new MentalabWireError("format");
  const length = input[offset + 2] | (input[offset + 3] << 8);
  if (length < c.timestampBytes + 4 || length > c.maxPayloadBytes)
    throw new MentalabWireError("format");
  const size = length + 4;
  if (size > input.length - offset) throw new MentalabWireError("format");
  const sentinel = input[offset] === 27 ? 255 : null;
  for (let i = 0; i < 4; i++)
    if (
      input[offset + size - 4 + i] !== (sentinel ?? [0xaf, 0xbe, 0xad, 0xde][i])
    )
      throw new MentalabWireError("format");
  return size;
}
/** One independent packet representation for recordings,host feeds,and later radio/serial routes. All29 public native packet IDs and opaque future IDs retain exact bytes. */
export function decodeMentalabPacket(
  input: Uint8Array,
  options: MentalabWireConfig,
): MentalabWirePacket {
  const c = mentalabWireConfig(options),
    b = mwBytes(input),
    size = mwFrameLength(b, 0, c);
  if (size !== b.length) throw new MentalabWireError("format");
  const raw = b.slice(),
    id = raw[0],
    body = raw.subarray(4 + c.timestampBytes, raw.length - 4),
    v = new DataView(body.buffer, body.byteOffset, body.byteLength),
    len = (n: number) => {
      if (body.length !== n) throw new MentalabWireError("format");
    },
    min = (n: number) => {
      if (body.length < n) throw new MentalabWireError("format");
    };
  const head = new DataView(raw.buffer),
    ticks =
      c.timestampBytes === 4
        ? BigInt(head.getUint32(4, true))
        : head.getBigUint64(4, true);
  const base = {
    profile: c.profile,
    timestampBytes: c.timestampBytes,
    counter: raw[1],
    declaredPayloadBytes: head.getUint16(2, true),
    clock: {
      ticks,
      tickRateHz: 100000 as const,
      clockId: "mentalab-device-ticks" as const,
      mapping: "unresolved-device-clock" as const,
    },
    raw,
    body,
    trailer: raw.subarray(raw.length - 4),
    integrity: "constant-trailer-only" as const,
  };
  const packet = (kind: string, data: unknown) =>
    ({ ...base, id, kind, data }) as MentalabWirePacket;
  if (Object.hasOwn(mentalabExgLayouts, id)) {
    const [channelCount, sampleCount, byteOrder, referenceVolts] =
        mentalabExgLayouts[id as keyof typeof mentalabExgLayouts],
      ble = byteOrder === "big",
      lanes = channelCount + (ble ? 0 : 1);
    len(lanes * sampleCount * 3);
    const wireCounts = new Int32Array(lanes * sampleCount);
    for (let i = 0; i < wireCounts.length; i++) {
      const p = i * 3;
      let n = ble
        ? (body[p] << 16) | (body[p + 1] << 8) | body[p + 2]
        : body[p] | (body[p + 1] << 8) | (body[p + 2] << 16);
      if (n & 0x800000) n -= 0x1000000;
      wireCounts[i] = n;
    }
    const counts = Array.from(
        { length: channelCount },
        () => new Int32Array(sampleCount),
      ),
      microvolts = Array.from(
        { length: channelCount },
        () => new Float64Array(sampleCount),
      );
    const status = ble
      ? null
      : {
          words: new Int32Array(sampleCount),
          ads: new Uint8Array(sampleCount),
          reserved: new Uint8Array(sampleCount),
          rateExponent: new Uint8Array(sampleCount),
          sampleRateHz: new Float64Array(sampleCount),
        };
    for (let sample = 0; sample < sampleCount; sample++) {
      if (status) {
        const word = wireCounts[sample * lanes];
        status.words[sample] = word;
        status.ads[sample] = word & 255;
        status.reserved[sample] = (word >>> 8) & 255;
        status.rateExponent[sample] = (word >>> 16) & 255;
        status.sampleRateHz[sample] = Math.trunc(
          16000 / 2 ** status.rateExponent[sample],
        );
      }
      for (let ch = 0; ch < channelCount; ch++) {
        const index = ble ? (ch & ~7) + (7 - (ch & 7)) : ch + 1,
          n = wireCounts[sample * lanes + index];
        counts[ch][sample] = n;
        microvolts[ch][sample] = ((n * referenceVolts) / (8388607 * 6)) * 1e6;
      }
    }
    return packet("exg", {
      channelCount,
      sampleCount,
      byteOrder,
      referenceVolts,
      gain: 6,
      wireCounts,
      counts,
      microvolts,
      status,
    } satisfies MentalabWireExg);
  }
  if (id === 13 || id === 14) {
    len(id === 13 ? 18 : 34);
    const counts = new Int16Array(9);
    for (let i = 0; i < 9; i++) counts[i] = v.getInt16(i * 2, true);
    const axis = (start: number, scale: number, flip = false) =>
      [
        counts[start] * scale * (flip ? -1 : 1),
        counts[start + 1] * scale,
        counts[start + 2] * scale,
      ] as const;
    let quaternion: Float32Array | null = null;
    if (id === 14) {
      quaternion = new Float32Array(4);
      for (let i = 0; i < 4; i++)
        quaternion[i] = v.getFloat32(18 + i * 4, true);
    }
    return packet("orientation", {
      counts,
      accelerometer: { values: axis(0, id === 13 ? 0.061 : 0.122), unit: "mg" },
      gyroscope: { values: axis(3, id === 13 ? 8.75 : 70), unit: "mdps" },
      magnetometer: { values: axis(6, 1.52, true), unit: "mgauss" },
      quaternion,
    });
  }
  if (id === 19) {
    len(5);
    const lightCounts = v.getUint16(1, true),
      batteryCounts = v.getUint16(3, true),
      batteryVolts = (16.8 / 6.8) * (1.8 / 2457) * batteryCounts;
    return packet("environment", {
      temperature: body[0],
      lightCounts,
      lightLux: (1000 / 4095) * lightCounts,
      batteryCounts,
      batteryVolts,
      estimatedBatteryPercent: Math.max(
        0,
        Math.min(Math.trunc(((batteryVolts - 3.45) / (4.1 - 3.45)) * 100), 100),
      ),
    });
  }
  if (id === 27) {
    len(8);
    return packet("timestamp", { hostTimestampWord: v.getBigUint64(0, true) });
  }
  if (id === 111) {
    len(0);
    return packet("disconnect", null);
  }
  if (id >= 96 && id <= 100) {
    const extended = id !== 96,
      ble = id >= 98,
      offset = extended ? 16 : 0;
    min(ble ? 22 : extended ? 21 : 4);
    const word = v.getUint16(offset, true),
      rate = body[offset + 2],
      mask = body[offset + 3],
      board = extended ? body.subarray(0, 15) : null,
      text = board ? utf8(board) : null,
      speed = ble ? body[21] : null;
    return packet("info", {
      firmwareWord: word,
      firmwareVersionText: String(word).split("").join("."),
      sampleRateExponent: rate,
      sampleRateHz: Math.trunc(16000 / 2 ** rate),
      adcMaskByte: mask,
      adcMaskMsbFirst: Array.from(
        { length: 8 },
        (_, i) => (mask >> (7 - i)) & 1,
      ),
      boardIdBytes: board,
      boardId: text?.text ?? null,
      boardIdUtf8: text?.utf8 ?? "absent",
      reservedByte: extended ? body[15] : null,
      memoryFlag: extended ? body[20] : null,
      speedInfoByte: speed,
      maxOnlineSampleRateHz:
        speed === null ? null : 250 * 2 ** (6 - (speed & 15)),
      maxOfflineSampleRateHz:
        speed === null ? null : 250 * 2 ** (6 - (speed >>> 4)),
      impedanceMode: ble && body[20] === 3,
      hypersync: id === 99 || id === 100,
      timeCommand: id === 100,
      extension: body.subarray(ble ? 22 : extended ? 21 : 4),
    } satisfies MentalabWireInfo);
  }
  if (id === 192) {
    min(1);
    return packet("ack", { opcode: body[0], extension: body.subarray(1) });
  }
  if (id === 193) {
    min(6);
    return packet("command-status", {
      opcode: body[0],
      status: body[5],
      reserved: body.subarray(1, 5),
      extension: body.subarray(6),
    });
  }
  if (id === 195 || id === 196 || id === 197) {
    if (!body.length || body.length % 4) throw new MentalabWireError("format");
    const pairs = body.length / 4,
      multiplier = id === 195 ? 0.001 : 0.01,
      rawPairs = Array.from({ length: pairs }, (_, i) => ({
        slopeWord: v.getUint16(i * 4, true),
        offsetWord: v.getUint16(i * 4 + 2, true),
      })),
      slopes = Float64Array.from(rawPairs, (p) => p.slopeWord * 10),
      offsets = Float64Array.from(rawPairs, (p) => p.offsetWord * multiplier);
    return packet("calibration", {
      rawPairs,
      slopes,
      offsets,
      offsetMultiplier: multiplier,
      sourceFourChannelExpansion: {
        slopes: Float64Array.from(
          { length: 4 },
          (_, i) => slopes[i < pairs ? i : 0],
        ),
        offsets: Float64Array.from(
          { length: 4 },
          (_, i) => offsets[i < pairs ? i : 0],
        ),
      },
    });
  }
  if (id === 194) {
    len(2);
    return packet("button", { code: v.getUint16(0, true) });
  }
  if (id === 177 || id === 178) {
    len(8);
    return packet("trigger", {
      direction: id === 178 ? "in" : "out",
      code: v.getUint16(4, true),
      addressWord: v.getUint16(6, true),
      prefix: body.subarray(0, 4),
    });
  }
  if (id === 199) {
    return packet("version", { bytes: body, ...utf8(body) });
  }
  return packet("opaque", { bytes: body });
}
/** Fixed buffer bounded by one maximum frame. Linear append,one decode per frame,no concatenation growth or hidden input remainder. */
export function createMentalabPacketDecoder(options: MentalabWireConfig) {
  const c = mentalabWireConfig(options),
    buffer = new Uint8Array(c.maxPayloadBytes + 4);
  let used = 0,
    need = 4,
    receivedBytes = 0,
    acceptedPackets = 0,
    feeding = false,
    finished = false,
    failed = false;
  const stats = (): MentalabWireDiagnostics => ({
    receivedBytes,
    acceptedPackets,
    pendingBytes: used,
    failed,
  });
  return Object.freeze({
    stats,
    finish() {
      if (feeding) throw new MentalabWireError("busy");
      if (failed) throw new MentalabWireError("format");
      if (used) {
        failed = true;
        throw new MentalabWireError("format");
      }
      finished = true;
    },
    feed(
      input: Uint8Array,
      emit: (packet: MentalabWirePacket) => boolean | void,
    ): number {
      if (feeding) throw new MentalabWireError("busy");
      if (finished) throw new MentalabWireError("closed");
      if (failed) throw new MentalabWireError("format");
      const b = mwBytes(input);
      if (typeof emit !== "function") throw new MentalabWireError("input");
      feeding = true;
      let offset = 0;
      try {
        while (offset < b.length) {
          const n = Math.min(need - used, b.length - offset);
          buffer.set(b.subarray(offset, offset + n), used);
          used += n;
          offset += n;
          receivedBytes += n;
          if (used === 4 && need === 4) {
            const length = buffer[2] | (buffer[3] << 8);
            if (length < c.timestampBytes + 4 || length > c.maxPayloadBytes)
              throw new MentalabWireError("format");
            need = 4 + length;
          }
          if (used === need) {
            const packet = decodeMentalabPacket(buffer.subarray(0, need), c);
            used = 0;
            need = 4;
            acceptedPackets++;
            const result = emit(packet);
            if (result !== undefined && typeof result !== "boolean") {
              void Promise.resolve(result).catch(() => {});
              throw new MentalabWireError("input");
            }
            if (result === false) break;
          }
        }
        return offset;
      } catch (e) {
        failed = true;
        throw e instanceof MentalabWireError
          ? e
          : new MentalabWireError("transport");
      } finally {
        feeding = false;
      }
    },
  });
}
