import {
  NoninError,
  type NoninFormat,
  type NoninPacket,
  type NoninBasicStatus,
  type NoninWaveStatus,
  type NoninWavePacket,
  type NoninDiagnostics,
} from "./types.js";

export function noninInteger(n: number, min: number, max: number): number {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new NoninError("input");
  return n;
}
function bytes(b: Uint8Array, max: number) {
  if (
    !(b instanceof Uint8Array) ||
    !(b.buffer instanceof ArrayBuffer) ||
    b.length > max
  )
    throw new NoninError("input");
}
const pulse = (value: number) => ({
  value,
  unit: "beats/min" as const,
  missing: value === 511,
  inDocumentedRange: value >= 18 && value <= 321,
});
const saturation = (value: number) => ({
  value,
  unit: "%" as const,
  missing: value === 127,
  inDocumentedRange: value <= 100,
});
const hr = (a: number, b: number) => pulse(((a & 3) << 7) | (b & 127));
const spo2 = (b: number) => saturation(b & 127);
function basicStatus(byte: number): NoninBasicStatus {
  return {
    byte,
    sensorDisconnect: !!(byte & 64),
    outOfTrack: !!(byte & 32),
    lowPerfusion: !!(byte & 16),
    marginalPerfusion: !!(byte & 8),
    artifact: !!(byte & 4),
  };
}
function waveStatus(byte: number): NoninWaveStatus {
  return {
    byte,
    sensorDisconnect: !!(byte & 64),
    artifact: !!(byte & 32),
    outOfTrack: !!(byte & 16),
    sensorAlarm: !!(byte & 8),
    perfusion: (["unspecified", "green", "red", "yellow"] as const)[
      (byte >> 1) & 3
    ],
    sync: !!(byte & 1),
  };
}
function frameError(
  format: NoninFormat,
  b: Uint8Array,
): "format" | "checksum" | undefined {
  if (format === 1)
    return !(b[0] & 128) || b[1] & 128 || b[2] & 128 ? "format" : undefined;
  if ((format === 2 && b[0] !== 1) || !(b[format === 2 ? 1 : 0] & 128))
    return "format";
  return ((b[0] + b[1] + b[2] + b[3]) & 255) !== b[4] ? "checksum" : undefined;
}
function packet<F extends NoninFormat>(
  format: F,
  raw: Uint8Array,
): NoninPacket<F> {
  if (format === 1)
    return {
      format,
      raw,
      status: basicStatus(raw[0]),
      pulseRate: { standard4: hr(raw[0], raw[1]) },
      oxygenSaturation: { standard4: spo2(raw[2]) },
      integrity: "framing-only",
    } as NoninPacket<F>;
  const statuses: NoninWaveStatus[] = [],
    floating = new Uint8Array(25),
    samples = format === 2 ? new Uint8Array(25) : new Uint16Array(25);
  for (let i = 0; i < 25; i++) {
    const p = i * 5;
    statuses.push(waveStatus(raw[p + (format === 2 ? 1 : 0)]));
    floating[i] = raw[p + 3];
    samples[i] = format === 2 ? raw[p + 2] : raw[p + 1] * 256 + raw[p + 2];
  }
  const f = floating;
  return {
    format,
    raw,
    statuses,
    floating,
    firmwareRevision: f[3],
    pulseRate: {
      standard4: hr(f[0], f[1]),
      standard8: hr(f[13], f[14]),
      display4: hr(f[19], f[20]),
      display8: hr(f[21], f[22]),
    },
    oxygenSaturation: {
      standard4: spo2(f[2]),
      standard8: spo2(f[15]),
      display4: spo2(f[8]),
      display8: spo2(f[16]),
      fast4: spo2(f[9]),
      beatToBeat: spo2(f[10]),
    },
    ppg: {
      samples,
      encoding: format === 2 ? "vendor-compressed-8bit" : "vendor-pleth-16bit",
      nominalSampleRateHz: 75,
      statuses,
    },
    integrity: "additive-checksum-and-packet-phase",
  } as unknown as NoninPacket<F>;
}
/** Decode exactly one complete OEM III Rev J packet. Copies input; validates every frame, checksum and SYNC phase.
 * Format1 has no checksum. Reserved floating bytes and unused high bits are retained, not reinterpreted as battery/timer data.
 */
export function decodeNoninPacket<const F extends NoninFormat>(
  format: F,
  input: Uint8Array,
): NoninPacket<F> {
  if (![1, 2, 7].includes(format)) throw new NoninError("input");
  bytes(input, 125);
  if (input.length !== (format === 1 ? 3 : 125)) throw new NoninError("format");
  const raw = Uint8Array.from(input);
  for (let i = 0; i < raw.length; i += format === 1 ? 3 : 5) {
    const f = raw.subarray(i, i + (format === 1 ? 3 : 5)),
      error = frameError(format, f);
    if (error) throw new NoninError(error);
    if (format !== 1 && !!(f[format === 2 ? 1 : 0] & 1) !== (i === 0))
      throw new NoninError("format");
  }
  return packet(format, raw);
}
/** Fixed 130-byte maximum assembly state. Initial connection can join mid-packet; no partial packet is emitted.
 * A callback returning false stops immediately after that packet; feed returns consumed input bytes for bounded backpressure.
 * Default fail is terminal after synchronization. Explicit resync drops the entire incomplete packet and searches for a checked SYNC frame.
 */
export function createNoninDecoder<const F extends NoninFormat>(
  format: F,
  options: { readonly corruption?: "fail" | "resync" } = {},
) {
  if (
    ![1, 2, 7].includes(format) ||
    (options.corruption !== undefined &&
      !["fail", "resync"].includes(options.corruption))
  )
    throw new NoninError("input");
  const corruption = options.corruption ?? "fail",
    size = format === 1 ? 3 : 5,
    frame = new Uint8Array(size),
    assembly = new Uint8Array(format === 1 ? 3 : 125);
  let used = 0,
    frames = 0,
    synchronized = false,
    feeding = false,
    terminal: NoninError | undefined;
  let receivedBytes = 0,
    acceptedPackets = 0,
    discardedBytes = 0,
    discardedPackets = 0,
    checksumErrors = 0,
    framingErrors = 0;
  const stats = (): NoninDiagnostics => ({
    receivedBytes,
    acceptedPackets,
    discardedBytes,
    discardedPackets,
    checksumErrors,
    framingErrors,
    pendingBytes: used + frames * size,
  });
  return Object.freeze({
    stats,
    feed(
      input: Uint8Array,
      onPacket: (packet: NoninPacket<F>) => boolean | void,
    ): number {
      bytes(input, 1048576);
      if (typeof onPacket !== "function") throw new NoninError("input");
      if (terminal) throw terminal;
      if (feeding) throw new NoninError("busy");
      feeding = true;
      try {
        for (let i = 0; i < input.length; i++) {
          receivedBytes++;
          frame[used++] = input[i];
          if (used < size) continue;
          const error = frameError(format, frame),
            sync = format === 1 || !!(frame[format === 2 ? 1 : 0] & 1),
            wrongPhase =
              format !== 1 && synchronized && sync !== (frames === 0);
          if (error || wrongPhase) {
            if (synchronized) {
              if (error === "checksum") checksumErrors++;
              else framingErrors++;
              if (corruption === "fail") {
                terminal = new NoninError(error ?? "format");
                throw terminal;
              }
            }
            if (frames) {
              discardedPackets++;
              discardedBytes += frames * size;
              frames = 0;
            }
            synchronized = false;
            // A valid early SYNC can start a replacement packet, but never completes the discarded one.
            if (!error && sync) {
              assembly.set(frame);
              frames = 1;
              used = 0;
              synchronized = true;
              continue;
            }
            frame.copyWithin(0, 1);
            used = size - 1;
            discardedBytes++;
            continue;
          }
          if (!frames && !sync) {
            frame.copyWithin(0, 1);
            used = size - 1;
            discardedBytes++;
            continue;
          }
          synchronized = true;
          assembly.set(frame, frames * size);
          frames++;
          used = 0;
          if (format === 1 || frames === 25) {
            const value = packet(format, assembly.slice());
            frames = 0;
            acceptedPackets++;
            if (onPacket(value) === false) return i + 1;
          }
        }
        return input.length;
      } finally {
        feeding = false;
      }
    },
  });
}
