import {
  NeuroelectricsTcpError as E,
  type NeuroelectricsTcpLayout,
  type NeuroelectricsTcpReadOptions,
  type NeuroelectricsTcpDecoder,
  type NeuroelectricsTcpPacket,
} from "./types.js";
export function tcpFields(
  v: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new E("input");
  const result: Record<string, unknown> = {};
  for (const k of Reflect.ownKeys(v)) {
    if (typeof k !== "string" || !keys.includes(k)) throw new E("input");
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (!d.enumerable || !("value" in d)) throw new E("input");
    result[k] = d.value;
  }
  return result;
}
export function tcpInteger(v: unknown, min: number, max: number): number {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new E("input");
  return v;
}
export function validateNeuroelectricsTcpLayout(
  input: NeuroelectricsTcpLayout,
): Readonly<NeuroelectricsTcpLayout> {
  const v = tcpFields(input, ["eeg", "markers", "sampleRateHz"]);
  if (
    !Array.isArray(v.eeg) ||
    v.eeg.length < 1 ||
    v.eeg.length > 256 ||
    typeof v.markers !== "boolean" ||
    typeof v.sampleRateHz !== "number" ||
    !Number.isFinite(v.sampleRateHz) ||
    v.sampleRateHz <= 0 ||
    v.sampleRateHz > 1000000
  )
    throw new E("input");
  const eeg = Array.from(v.eeg, (row) => {
    const c = tcpFields(row, ["label"]);
    if (
      typeof c.label !== "string" ||
      !c.label.length ||
      c.label.length > 256 ||
      /[\x00-\x1f\x7f]/.test(c.label)
    )
      throw new E("input");
    return Object.freeze({ label: c.label });
  });
  return Object.freeze({
    eeg: Object.freeze(eeg),
    markers: v.markers,
    sampleRateHz: v.sampleRateHz,
  });
}
/** Headerless NIC stream decoder. Explicit frame width is authoritative: wrong widths cannot be detected or resynchronized from these bytes. */
export function createNeuroelectricsTcpDecoder(
  input: NeuroelectricsTcpLayout,
  options: NeuroelectricsTcpReadOptions = {},
): NeuroelectricsTcpDecoder {
  const layout = validateNeuroelectricsTcpLayout(input),
    o = tcpFields(options, ["batchSamples"]),
    batch = tcpInteger(o.batchSamples ?? 128, 1, 4096),
    width = (layout.eeg.length + Number(layout.markers)) * 4;
  if (batch * width * 2 > 4194304) throw new E("capacity");
  let buffer: Uint8Array | undefined = new Uint8Array(batch * width),
    pending = 0,
    frames = 0,
    closed = false;
  const stats = () =>
    Object.freeze({
      closed,
      frames,
      pendingBytes: pending,
      workspaceBytes: buffer?.byteLength ?? 0,
    });
  const check = () => {
    if (closed) throw new E("closed");
  };
  const close = () => {
    closed = true;
    buffer = undefined;
    pending = 0;
  };
  function feed(
    bytes: Uint8Array,
    emit: (packet: NeuroelectricsTcpPacket) => boolean | void,
  ): number {
    check();
    if (
      !(bytes instanceof Uint8Array) ||
      !(bytes.buffer instanceof ArrayBuffer) ||
      bytes.length > 1048576 ||
      typeof emit !== "function"
    )
      throw new E("input");
    let offset = 0;
    while (offset < bytes.length) {
      const count = Math.min(buffer!.length - pending, bytes.length - offset);
      buffer!.set(bytes.subarray(offset, offset + count), pending);
      offset += count;
      pending += count;
      const n = Math.floor(pending / width);
      if (!n) continue;
      if (!Number.isSafeInteger(frames + n)) {
        close();
        throw new E("sequence");
      }
      const raw = buffer!.slice(0, n * width),
        view = new DataView(raw.buffer),
        rows = layout.eeg.map(() => new Int32Array(n)),
        markers = layout.markers ? new Int32Array(n) : undefined;
      for (let i = 0, at = 0; i < n; i++) {
        for (const row of rows) {
          row[i] = view.getInt32(at, false);
          at += 4;
        }
        if (markers) {
          markers[i] = view.getInt32(at, false);
          at += 4;
        }
      }
      const packet: NeuroelectricsTcpPacket = Object.freeze({
        format: "neuroelectrics-nic-tcp-int32be",
        layout,
        firstSample: frames,
        sampleCount: n,
        bytes: raw,
        channels: Object.freeze(
          rows.map((values, channelIndex) =>
            Object.freeze({
              channelIndex,
              label: layout.eeg[channelIndex].label,
              unit: "nV" as const,
              values,
            }),
          ),
        ),
        ...(markers ? { markers } : {}),
      });
      frames += n;
      buffer!.copyWithin(0, n * width, pending);
      pending -= n * width;
      if (emit(packet) === false) return offset;
      check();
    }
    return offset;
  }
  return Object.freeze({
    layout,
    feed,
    stats,
    close,
    finish() {
      check();
      const incomplete = pending !== 0;
      close();
      if (incomplete) throw new E("format");
    },
  });
}
/** Exact documented ASCII trigger tag, with no terminator or implicit case change. Zero and signed-int32 minimum are outside the documented outbound range. */
export function encodeNeuroelectricsTcpMarker(code: number): Uint8Array {
  tcpInteger(code, -2147483647, 2147483647);
  if (code === 0) throw new E("input");
  return new TextEncoder().encode(`<TRIGGER>${code}</TRIGGER>`);
}
