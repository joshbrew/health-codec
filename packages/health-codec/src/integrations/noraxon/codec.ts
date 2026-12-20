import {
  NoraxonError,
  type NoraxonJson,
  type NoraxonHeaders,
  type NoraxonSamples,
  type NoraxonHeader,
  type NoraxonReading,
  type NoraxonChannel,
} from "./types.js";
export const integer = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new NoraxonError("input");
  return n;
};
const object = (x: unknown): x is Record<string, NoraxonJson> =>
  !!x && typeof x === "object" && !Array.isArray(x);
const safeIndex = (x: unknown) =>
  typeof x === "number" && Number.isSafeInteger(x) && x >= 0;
const text = (x: unknown) => typeof x === "string" && x.length <= 4096;
/** Bounded JSON graph validation after byte-bounded UTF-8 decoding. No coercion, partial-vector truncation or nonfinite samples. */
export function parseNoraxonJson(
  text: string,
  maxNodes = 262144,
  maxDepth = 32,
): NoraxonJson {
  integer(maxNodes, 1, 1048576);
  integer(maxDepth, 1, 64);
  if (typeof text !== "string") throw new NoraxonError("input");
  if (text.length > 16777216) throw new NoraxonError("capacity");
  let x: unknown;
  try {
    x = JSON.parse(text);
  } catch {
    throw new NoraxonError("format");
  }
  let nodes = 0;
  // Container frames keep scratch space proportional to nesting, not sample count.
  const stack: { values: readonly unknown[]; index: number; depth: number }[] =
    [{ values: [x], index: 0, depth: 0 }];
  while (stack.length) {
    const frame = stack[stack.length - 1];
    if (frame.index === frame.values.length) {
      stack.pop();
      continue;
    }
    const v = frame.values[frame.index++];
    if (++nodes > maxNodes || frame.depth > maxDepth)
      throw new NoraxonError("capacity");
    if (typeof v === "number" && !Number.isFinite(v))
      throw new NoraxonError("format");
    if (v && typeof v === "object") {
      const values = Array.isArray(v) ? v : Object.values(v);
      if (values.length > maxNodes - nodes) throw new NoraxonError("capacity");
      stack.push({ values, index: 0, depth: frame.depth + 1 });
    }
  }
  if (!object(x)) throw new NoraxonError("format");
  if (x.error) throw new NoraxonError("fault");
  return x as NoraxonJson;
}
export function noraxonHeaders(x: NoraxonJson): NoraxonHeaders {
  if (!object(x)) throw new NoraxonError("format");
  if (x.ver !== 1 && x.ver !== "1") throw new NoraxonError("unsupported");
  if (!Array.isArray(x.headers) || !x.headers.length || x.headers.length > 1024)
    throw new NoraxonError("format");
  const seen = new Set<number>();
  for (const h of x.headers) {
    if (
      !object(h) ||
      !safeIndex(h.index) ||
      seen.has(h.index as number) ||
      !["name", "id", "type", "device", "units"].every((k) => text(h[k])) ||
      typeof h.samplerate !== "number" ||
      !Number.isFinite(h.samplerate) ||
      h.samplerate < 0
    )
      throw new NoraxonError("format");
    if (h.timestamp0_pc_us != null && !safeIndex(h.timestamp0_pc_us))
      throw new NoraxonError("format");
    if (
      h.ppm != null &&
      (typeof h.ppm !== "number" ||
        !Number.isFinite(h.ppm) ||
        h.ppm <= -1000000)
    )
      throw new NoraxonError("format");
    if (h.timestamp0_pc_us != null && !(h.samplerate > 0))
      throw new NoraxonError("format");
    seen.add(h.index as number);
  }
  return x as unknown as NoraxonHeaders;
}
export function noraxonSamples(x: NoraxonJson): NoraxonSamples {
  if (!object(x) || !Array.isArray(x.channels) || x.channels.length > 4096)
    throw new NoraxonError("format");
  for (const b of x.channels) {
    if (
      !object(b) ||
      !safeIndex(b.index) ||
      !Array.isArray(b.samples) ||
      !b.samples.every((v) => typeof v === "number" && Number.isFinite(v)) ||
      (b.samples.length
        ? !safeIndex(b.sampleindex)
        : b.sampleindex !== undefined && !safeIndex(b.sampleindex))
    )
      throw new NoraxonError("format");
  }
  return x as unknown as NoraxonSamples;
}
export function sameNoraxonSchema(a: NoraxonHeader, b: NoraxonHeader) {
  return ["index", "id", "name", "type", "device", "units", "samplerate"].every(
    (k) => a[k] === b[k],
  );
}
export const noraxonComponents = (type: string): 1 | 3 | null =>
  type.startsWith("real.") ? 1 : type.startsWith("vector3.") ? 3 : null;
/** Pure projection with explicit native-QPC model. No local/UTC/LSL time is substituted. */
export function noraxonChannels(
  input: Omit<NoraxonReading, "channels">,
  expected: Map<number, number>,
  revision: number,
): readonly NoraxonChannel[] {
  const headers = new Map(input.headers.data.headers.map((h) => [h.index, h])),
    next = new Map(expected),
    out: NoraxonChannel[] = [];
  for (const b of input.samples.data.channels) {
    const header = headers.get(b.index);
    if (!header) throw new NoraxonError("descriptor");
    if (!b.samples.length) continue;
    const first = b.sampleindex!;
    const components = noraxonComponents(header.type);
    if (components && b.samples.length % components)
      throw new NoraxonError("format");
    const count = components ? b.samples.length / components : null,
      prior = next.get(b.index);
    if (count !== null && !Number.isSafeInteger(first + count))
      throw new NoraxonError("format");
    const continuity: NoraxonChannel["continuity"] =
      count === null
        ? { kind: "unknown" }
        : prior === undefined
          ? { kind: "first" }
          : {
              kind:
                first === prior
                  ? "contiguous"
                  : first > prior
                    ? "gap"
                    : "backward",
              expectedIndex: prior,
              delta: first - prior,
            };
    if (count !== null) next.set(b.index, Math.max(prior ?? 0, first + count));
    const period =
      header.samplerate > 0
        ? (1000000 / header.samplerate) * (1 + (header.ppm ?? 0) / 1000000)
        : 0;
    if (
      header.timestamp0_pc_us != null &&
      (!Number.isFinite(period) || period <= 0)
    )
      throw new NoraxonError("format");
    out.push({
      header,
      sampleindex: first,
      values: Float64Array.from(b.samples),
      components,
      sampleCount: count,
      continuity,
      timing:
        header.timestamp0_pc_us != null
          ? {
              revision,
              clockId: `noraxon-MR-QPC:${JSON.stringify([input.source.targetUserId, input.source.connectionId, input.source.deviceId])}`,
              timestamp0_pc_us: header.timestamp0_pc_us,
              ppm: header.ppm ?? 0,
              samplePeriodUs: period,
            }
          : null,
      raw: b,
    });
  }
  expected.clear();
  for (const [key, value] of next) expected.set(key, value);
  return out;
}
