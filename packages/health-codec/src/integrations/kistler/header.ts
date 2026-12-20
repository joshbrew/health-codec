import { HealthImportError as E } from "../../files/binary.js";
import type { KistlerDatHeader } from "./types.js";
const view = (b: Uint8Array) =>
  new DataView(b.buffer, b.byteOffset, b.byteLength);
const text = (b: Uint8Array) =>
  Array.from(b, (n) => String.fromCharCode(n)).join("");
/** Exact observed single-device layout only. All uncertain fields stay native.
 * read must supply exact bounded owned ranges; the caller owns its deadline. */
export async function readKistlerHeader(
  read: (at: number, n: number) => Promise<Uint8Array>,
  maxRows: number,
): Promise<KistlerDatHeader> {
  const chunks: Uint8Array[] = [];
  let at = 0;
  const take = async (n: number) => {
    if (!Number.isSafeInteger(n) || n < 0 || at + n > 65536)
      throw new E("capacity", at);
    const b = await read(at, n);
    chunks.push(b);
    at += n;
    return b;
  };
  const prefix = await take(32),
    pv = view(prefix);
  if (pv.getInt32(0, true) !== 2) throw new E("unsupported");
  // The marker is not treated as a documented version or device count.
  if (pv.getInt32(16, true) !== 1 || pv.getInt32(20, true) !== 3)
    throw new E("unsupported", 16);
  const middle = await take(34),
    general = await take(56),
    g = view(general);
  const channels = g.getInt32(0, true),
    rows = g.getInt32(4, true),
    rate = g.getFloat64(16, true),
    resolution = g.getInt32(12, true);
  if (channels !== 8) throw new E("unsupported", 66);
  if (rows < 0 || !Number.isFinite(rate) || rate <= 0)
    throw new E("format", 66);
  if (rows > maxRows) throw new E("capacity", 70);
  const generalText = text(await take(g.getUint16(54, true))),
    deviceOffset = at,
    fixed = await take(64),
    d = view(fixed);
  if (
    d.getInt32(12, true) !== channels ||
    d.getInt32(16, true) !== rows ||
    d.getInt32(24, true) !== resolution ||
    !Object.is(d.getFloat64(28, true), rate)
  )
    throw new E("format", deviceOffset);
  const string = async () => text(await take((await take(1))[0]));
  const strings = Object.freeze([
    await string(),
    await string(),
    await string(),
  ] as const);
  const geometry = await take(92),
    q = view(geometry);
  const amplifierStrings = Object.freeze([
    await string(),
    await string(),
    await string(),
  ] as const);
  const tail = await take(368),
    t = view(tail),
    raw = new Uint8Array(at);
  let offset = 0;
  for (const b of chunks) {
    raw.set(b, offset);
    offset += b.length;
  }
  const words = (v: DataView, n: number, start = 0) =>
    Object.freeze(
      Array.from({ length: n }, (_, i) => v.getInt32(start + i * 4, true)),
    );
  const doubles = (start: number) =>
    Object.freeze(
      Array.from({ length: 16 }, (_, i) => t.getFloat64(start + i * 8, true)),
    );
  return Object.freeze({
    profile: "observed-dll1-planar-f32-le",
    marker: 2,
    tableDimensions: Object.freeze([1, 3] as const),
    prefixWords: words(pv, 4),
    tableValues: Object.freeze([
      pv.getInt32(28, true),
      view(middle).getInt32(0, true),
      view(middle).getInt32(4, true),
    ]),
    channels: 8,
    sampleCount: rows,
    sampleRate: rate,
    resolutionWord: resolution,
    generalWord8: g.getInt32(8, true),
    generalWords24: words(g, 7, 24),
    generalWord52: g.getUint16(52, true),
    generalText,
    deviceOffset,
    device: Object.freeze({
      fixedWords: words(d, 16),
      strings,
      contactStart: q.getInt32(0, true),
      contactEnd: q.getInt32(4, true),
      valueAfterContact: q.getFloat64(8, true),
      wordAfterContact: q.getInt32(16, true),
      geometryValues: Object.freeze([
        q.getFloat64(20, true),
        q.getFloat64(28, true),
        q.getFloat64(36, true),
        q.getFloat64(44, true),
      ] as const),
      zValues: Object.freeze([
        q.getFloat64(76, true),
        q.getFloat64(84, true),
      ] as const),
      amplifierStrings,
      outputValue: t.getFloat64(0, true),
      scaleValues: doubles(8),
      rangeValues: doubles(136),
      raw: raw.subarray(deviceOffset),
    }),
    dataOffset: at,
    layout: "channel-major",
    raw,
  });
}
