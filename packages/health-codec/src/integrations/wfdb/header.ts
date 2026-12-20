import { WfdbError } from "./types.js";
import type {
  WfdbHeader,
  WfdbSignal,
  WfdbSegment,
  WfdbLimits,
} from "./types.js";
export const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
export const number = (s: string): number => {
  if (!decimal.test(s) || !Number.isFinite(Number(s)))
    throw new WfdbError("format");
  return Number(s);
};
export const integer = (
  s: string,
  min = -2147483648,
  max = 2147483647,
): number => {
  if (!/^[+-]?\d+$/.test(s)) throw new WfdbError("format");
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new WfdbError("bounds");
  return n;
};
export const big = (s: string): bigint => {
  if (!/^\d{1,32}$/.test(s)) throw new WfdbError("format");
  return BigInt(s);
};
export const limit = (
  v: number | undefined,
  d: number,
  max: number,
  min = 1,
): number => {
  v ??= d;
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new WfdbError("input");
  return v;
};
export function wfdbLimits(o: WfdbLimits = {}) {
  if (!o || typeof o !== "object" || Array.isArray(o))
    throw new WfdbError("input");
  return Object.freeze({
    maxHeaderBytes: limit(o.maxHeaderBytes, 1048576, 16777216),
    maxLineBytes: limit(o.maxLineBytes, 4096, 65536),
    maxSignals: limit(o.maxSignals, 512, 4096),
    maxSegments: limit(o.maxSegments, 1024, 16384),
    maxReadBytes: limit(o.maxReadBytes, 8388608, 67108864),
    maxReplayBytes: limit(o.maxReplayBytes, 16777216, 268435456),
    maxFileBytes: limit(o.maxFileBytes, 34359738368, 1099511627776),
    timeoutMs: limit(o.timeoutMs, 30000, 120000),
  });
}
/** Parse the established header grammar; defaults are explicit and the complete UTF-8 bytes/text are preserved. No filenames are opened. */
export function parseWfdbHeader(
  input: Uint8Array,
  options: WfdbLimits = {},
): WfdbHeader {
  const l = wfdbLimits(options);
  if (
    !(input instanceof Uint8Array) ||
    (typeof SharedArrayBuffer !== "undefined" &&
      input.buffer instanceof SharedArrayBuffer)
  )
    throw new WfdbError("input");
  if (input.length > l.maxHeaderBytes) throw new WfdbError("bounds");
  const raw = input.slice();
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(raw);
  } catch {
    throw new WfdbError("format");
  }
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text))
    throw new WfdbError("format");
  const lines = text.split(/\r?\n/);
  if (lines.some((s) => new TextEncoder().encode(s).length > l.maxLineBytes))
    throw new WfdbError("bounds");
  const specs = lines
    .map((s, line) => ({ s: s.trim(), line }))
    .filter((v) => v.s && !v.s.startsWith("#"));
  if (!specs.length) throw new WfdbError("format");
  const r = specs[0].s.split(/\s+/),
    name = /^([A-Za-z0-9_-]+)(?:\/(\d+))?$/.exec(r[0]);
  if (!name || r.length < 2 || r.length > 6) throw new WfdbError("format");
  const signalCount = integer(r[1], 0, l.maxSignals),
    segmentCount =
      name[2] === undefined ? null : integer(name[2], 1, l.maxSegments);
  const fs =
    r[2] === undefined
      ? undefined
      : /^([^/()]+)(?:\/([^()]+)(?:\(([^()]+)\))?)?$/.exec(r[2]);
  if (r[2] && !fs) throw new WfdbError("format");
  const frameRateText = fs?.[1] ?? "250",
    frameRateHz = number(frameRateText);
  if (frameRateHz <= 0) throw new WfdbError("format");
  const counter = fs?.[2] === undefined ? undefined : number(fs[2]),
    baseCounter = fs?.[3] === undefined ? 0 : number(fs[3]),
    frames = r[3] === undefined || big(r[3]) === 0n ? null : big(r[3]);
  if (
    (r[4] && !/^\d{1,2}:\d{1,2}(?::\d{1,2}(?:\.\d+)?)?$/.test(r[4])) ||
    (r[5] && !/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(r[5]))
  )
    throw new WfdbError("format");
  const wanted = segmentCount ?? signalCount;
  if (specs.length - 1 < wanted) throw new WfdbError("truncated");
  const signals: WfdbSignal[] = [],
    segments: WfdbSegment[] = [];
  for (let i = 0; i < wanted; i++) {
    const line = specs[i + 1].s,
      p = line.split(/\s+/);
    if (segmentCount !== null) {
      if (p.length !== 2 || (p[0] !== "~" && !/^[A-Za-z0-9_-]+$/.test(p[0])))
        throw new WfdbError("format");
      const n = big(p[1]);
      if (n === 0n && i !== 0) throw new WfdbError("format");
      segments.push(
        Object.freeze({
          index: i,
          recordName: p[0],
          frames: n,
          gap: p[0] === "~",
          layout: i === 0 && n === 0n,
          rawLine: line,
        }),
      );
      continue;
    }
    const f = /^(\d+)(?:x(\d+))?(?::(\d+))?(?:\+(\d+))?$/.exec(p[1] ?? "");
    if (!f || p[0].length > 1024) throw new WfdbError("format");
    const format = integer(f[1], 0, 100000),
      spf = f[2] ? integer(f[2], 1, 65536) : 1,
      skew = f[3] ? integer(f[3], 0, 2147483647) : 0,
      offset = f[4] ? big(f[4]) : 0n;
    const gain =
      p[2] === undefined
        ? undefined
        : /^([^()/]+)(?:\(([+-]?\d+)\))?(?:\/([^\s]+))?$/.exec(p[2]);
    if (p[2] && !gain) throw new WfdbError("format");
    const g = gain ? number(gain[1]) : null,
      adcZero = p[4] === undefined ? 0 : integer(p[4]);
    const resolution =
      p[3] === undefined || integer(p[3], 0, 32) === 0
        ? Math.min(
            format === 8 ? 10 : 12,
            ({ 80: 8, 310: 10, 311: 10 } as Record<number, number>)[format] ??
              32,
          )
        : integer(p[3], 1, 32);
    signals.push(
      Object.freeze({
        index: i,
        fileName: p[0],
        format,
        samplesPerFrame: spf,
        skewSamples: skew,
        byteOffset: offset,
        gain: g,
        gainText: gain?.[1],
        baseline: gain?.[2] === undefined ? adcZero : integer(gain[2]),
        baselineExplicit: gain?.[2] !== undefined,
        unit: gain?.[3],
        conventionalUnit: "mV",
        adcResolution: resolution,
        adcZero,
        initialValue: p[5] === undefined ? adcZero : integer(p[5]),
        checksum:
          p[6] === undefined
            ? null
            : (integer(p[6], -65536, 65535) << 16) >> 16,
        blockSize: p[7] === undefined ? 0 : integer(p[7]),
        description: p.length > 8 ? p.slice(8).join(" ") : undefined,
        rawLine: line,
      }),
    );
  }
  if (
    segments.length &&
    frames !== null &&
    segments.reduce((n, s) => n + s.frames, 0n) !== frames
  )
    throw new WfdbError("format");
  const last = specs[wanted]?.line ?? specs[0].line;
  return Object.freeze({
    recordName: name[1],
    signalCount,
    segmentCount,
    frameRateHz,
    frameRateText,
    frameRateDefaulted: r[2] === undefined,
    counterFrequencyHz:
      counter === undefined || counter <= 0 ? frameRateHz : counter,
    counterFrequencyText: fs?.[2],
    baseCounter,
    baseCounterText: fs?.[3],
    frames,
    baseTime: r[4],
    baseDate: r[5],
    signals: Object.freeze(signals),
    segments: Object.freeze(segments),
    comments: Object.freeze(
      lines.flatMap((s, line) =>
        s.trimStart().startsWith("#")
          ? [
              Object.freeze({
                line,
                text: s.trimStart().slice(1),
                info: segmentCount === null && line > last,
              }),
            ]
          : [],
      ),
    ),
    extraLines: Object.freeze(specs.slice(wanted + 1).map((v) => v.s)),
    raw,
    text,
  });
}
