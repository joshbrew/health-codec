import {
  CephasonicsCodecError as E,
  type CephasonicsChcap12Options,
  type CephasonicsChcap12Frame,
} from "./types.js";
function integer(n: unknown, min: number, max: number): number {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new E("input");
  return n;
}
function shared(buffer: ArrayBufferLike) {
  return (
    typeof SharedArrayBuffer !== "undefined" &&
    buffer instanceof SharedArrayBuffer
  );
}
/** Independent CPU decoder for the pinned SUPRA Cephasonics64-channel CHCAP payload.
 * Each beam/sample is96bytes:16little-endian groups of four signed12-bit values.
 * Physical channel blocks0..15,32..47,16..31,48..63 are restored into sample-fast channel rows.
 * One platform/payload only:does not infer ScanData ABI,frame IDs,timestamps,calibration or platform assembly.
 * Borrowed input is copied once before decoding. Supplying output avoids decoded-array allocation;
 * select/run this function in your acquisition worker for large frames. No runtime/backend is imported. */
export function decodeCephasonicsChcap12(
  data: Uint8Array,
  input: CephasonicsChcap12Options,
): CephasonicsChcap12Frame {
  if (
    !(data instanceof Uint8Array) ||
    shared(data.buffer) ||
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new E("input");
  const o: Record<string, unknown> = Object.create(null);
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k)!;
    if (
      typeof k !== "string" ||
      !["beams", "samples", "output", "maxValues", "maxRetainedBytes"].includes(
        k,
      ) ||
      !("value" in d)
    )
      throw new E("input");
    o[k] = d.value;
  }
  const beams = integer(o.beams, 0, 2147483647),
    samples = integer(o.samples, 0, 2147483647),
    maxValues = integer(
      o.maxValues === undefined ? 4194304 : o.maxValues,
      0,
      67108864,
    ),
    maxRetainedBytes = integer(
      o.maxRetainedBytes === undefined ? 67108864 : o.maxRetainedBytes,
      0,
      268435456,
    );
  const count = BigInt(beams) * 64n * BigInt(samples),
    bytes = (count * 3n) / 2n;
  if (count > BigInt(maxValues)) throw new E("capacity");
  if (BigInt(data.byteLength) !== bytes) throw new E("format");
  const supplied = o.output;
  if (
    supplied !== undefined &&
    (!(supplied instanceof Int16Array) ||
      shared(supplied.buffer) ||
      BigInt(supplied.length) !== count)
  )
    throw new E("input");
  const outputBytes =
    supplied instanceof Int16Array
      ? BigInt(supplied.buffer.byteLength)
      : count * 2n;
  if (bytes + outputBytes > BigInt(maxRetainedBytes)) throw new E("capacity");
  const raw = new Uint8Array(data),
    out =
      supplied instanceof Int16Array ? supplied : new Int16Array(Number(count));
  // Empty axes must not turn an empty payload into billions of no-op beam iterations.
  if (count) {
    const offsets = new Int32Array(16);
    for (let g = 0; g < 16; g++)
      offsets[g] =
        (g < 4 ? g : g < 8 ? g + 4 : g < 12 ? g - 4 : g) * 4 * samples;
    let source = 0;
    for (let beam = 0; beam < beams; beam++) {
      const base = beam * 64 * samples;
      for (let sample = 0; sample < samples; sample++) {
        for (let group = 0; group < 16; group++, source += 6) {
          const at = base + offsets[group] + sample;
          out[at] = ((raw[source] | ((raw[source + 1] & 15) << 8)) << 20) >> 20;
          out[at + samples] =
            (((raw[source + 1] >> 4) | (raw[source + 2] << 4)) << 20) >> 20;
          out[at + 2 * samples] =
            ((raw[source + 3] | ((raw[source + 4] & 15) << 8)) << 20) >> 20;
          out[at + 3 * samples] =
            (((raw[source + 4] >> 4) | (raw[source + 5] << 4)) << 20) >> 20;
        }
      }
    }
  }
  return Object.freeze({
    format: "supra-cephasonics-chcap64-packed12",
    beams,
    channels: 64,
    samplesPerChannel: samples,
    shape: Object.freeze([beams, 64, samples] as const),
    order: "beam-channel-sample",
    unit: "native-adc-counts",
    samples: out,
    raw,
    retainedBytes: raw.byteLength + out.buffer.byteLength,
    reusedOutput: supplied !== undefined,
  });
}
