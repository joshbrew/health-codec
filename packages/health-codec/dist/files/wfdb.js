// src/integrations/wfdb/types.ts
var WfdbError = class extends Error {
  constructor(code) {
    super(`WFDB ${code}`);
    this.code = code;
    this.name = "WfdbError";
  }
  code;
};

// src/integrations/wfdb/header.ts
var decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
var number = (s) => {
  if (!decimal.test(s) || !Number.isFinite(Number(s)))
    throw new WfdbError("format");
  return Number(s);
};
var integer = (s, min = -2147483648, max = 2147483647) => {
  if (!/^[+-]?\d+$/.test(s)) throw new WfdbError("format");
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new WfdbError("bounds");
  return n;
};
var big = (s) => {
  if (!/^\d{1,32}$/.test(s)) throw new WfdbError("format");
  return BigInt(s);
};
var limit = (v, d, max, min = 1) => {
  v ??= d;
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new WfdbError("input");
  return v;
};
function wfdbLimits(o = {}) {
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
    timeoutMs: limit(o.timeoutMs, 3e4, 12e4)
  });
}
function parseWfdbHeader(input, options = {}) {
  const l = wfdbLimits(options);
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
    throw new WfdbError("input");
  if (input.length > l.maxHeaderBytes) throw new WfdbError("bounds");
  const raw = input.slice();
  let text;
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
  const specs = lines.map((s, line) => ({ s: s.trim(), line })).filter((v) => v.s && !v.s.startsWith("#"));
  if (!specs.length) throw new WfdbError("format");
  const r = specs[0].s.split(/\s+/), name = /^([A-Za-z0-9_-]+)(?:\/(\d+))?$/.exec(r[0]);
  if (!name || r.length < 2 || r.length > 6) throw new WfdbError("format");
  const signalCount = integer(r[1], 0, l.maxSignals), segmentCount = name[2] === void 0 ? null : integer(name[2], 1, l.maxSegments);
  const fs = r[2] === void 0 ? void 0 : /^([^/()]+)(?:\/([^()]+)(?:\(([^()]+)\))?)?$/.exec(r[2]);
  if (r[2] && !fs) throw new WfdbError("format");
  const frameRateText = fs?.[1] ?? "250", frameRateHz = number(frameRateText);
  if (frameRateHz <= 0) throw new WfdbError("format");
  const counter = fs?.[2] === void 0 ? void 0 : number(fs[2]), baseCounter = fs?.[3] === void 0 ? 0 : number(fs[3]), frames = r[3] === void 0 || big(r[3]) === 0n ? null : big(r[3]);
  if (r[4] && !/^\d{1,2}:\d{1,2}(?::\d{1,2}(?:\.\d+)?)?$/.test(r[4]) || r[5] && !/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(r[5]))
    throw new WfdbError("format");
  const wanted = segmentCount ?? signalCount;
  if (specs.length - 1 < wanted) throw new WfdbError("truncated");
  const signals = [], segments = [];
  for (let i = 0; i < wanted; i++) {
    const line = specs[i + 1].s, p = line.split(/\s+/);
    if (segmentCount !== null) {
      if (p.length !== 2 || p[0] !== "~" && !/^[A-Za-z0-9_-]+$/.test(p[0]))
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
          rawLine: line
        })
      );
      continue;
    }
    const f = /^(\d+)(?:x(\d+))?(?::(\d+))?(?:\+(\d+))?$/.exec(p[1] ?? "");
    if (!f || p[0].length > 1024) throw new WfdbError("format");
    const format = integer(f[1], 0, 1e5), spf = f[2] ? integer(f[2], 1, 65536) : 1, skew = f[3] ? integer(f[3], 0, 2147483647) : 0, offset = f[4] ? big(f[4]) : 0n;
    const gain = p[2] === void 0 ? void 0 : /^([^()/]+)(?:\(([+-]?\d+)\))?(?:\/([^\s]+))?$/.exec(p[2]);
    if (p[2] && !gain) throw new WfdbError("format");
    const g = gain ? number(gain[1]) : null, adcZero = p[4] === void 0 ? 0 : integer(p[4]);
    const resolution = p[3] === void 0 || integer(p[3], 0, 32) === 0 ? Math.min(
      format === 8 ? 10 : 12,
      { 80: 8, 310: 10, 311: 10 }[format] ?? 32
    ) : integer(p[3], 1, 32);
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
        baseline: gain?.[2] === void 0 ? adcZero : integer(gain[2]),
        baselineExplicit: gain?.[2] !== void 0,
        unit: gain?.[3],
        conventionalUnit: "mV",
        adcResolution: resolution,
        adcZero,
        initialValue: p[5] === void 0 ? adcZero : integer(p[5]),
        checksum: p[6] === void 0 ? null : integer(p[6], -65536, 65535) << 16 >> 16,
        blockSize: p[7] === void 0 ? 0 : integer(p[7]),
        description: p.length > 8 ? p.slice(8).join(" ") : void 0,
        rawLine: line
      })
    );
  }
  if (segments.length && frames !== null && segments.reduce((n, s) => n + s.frames, 0n) !== frames)
    throw new WfdbError("format");
  const last = specs[wanted]?.line ?? specs[0].line;
  return Object.freeze({
    recordName: name[1],
    signalCount,
    segmentCount,
    frameRateHz,
    frameRateText,
    frameRateDefaulted: r[2] === void 0,
    counterFrequencyHz: counter === void 0 || counter <= 0 ? frameRateHz : counter,
    counterFrequencyText: fs?.[2],
    baseCounter,
    baseCounterText: fs?.[3],
    frames,
    baseTime: r[4],
    baseDate: r[5],
    signals: Object.freeze(signals),
    segments: Object.freeze(segments),
    comments: Object.freeze(
      lines.flatMap(
        (s, line) => s.trimStart().startsWith("#") ? [
          Object.freeze({
            line,
            text: s.trimStart().slice(1),
            info: segmentCount === null && line > last
          })
        ] : []
      )
    ),
    extraLines: Object.freeze(specs.slice(wanted + 1).map((v) => v.s)),
    raw,
    text
  });
}

// src/integrations/wfdb/samples.ts
var wfdbSampleFormats = Object.freeze([
  0,
  8,
  16,
  24,
  32,
  61,
  80,
  160,
  212,
  310,
  311
]);
var sentinel = (format) => format === 8 ? null : {
  0: 0,
  16: -32768,
  24: -8388608,
  32: -2147483648,
  61: -32768,
  80: -128,
  160: -32768,
  212: -2048,
  310: -512,
  311: -512,
  508: -128,
  516: -32768,
  524: -8388608
}[format] ?? null;
function encodedBytes(n, format) {
  if (format === 212) return Math.floor(n / 2) * 3 + (n % 2 ? 2 : 0);
  if (format === 310) return Math.floor(n / 3) * 4 + [0, 2, 4][n % 3];
  if (format === 311) return Math.floor(n / 3) * 4 + [0, 2, 3][n % 3];
  const width = { 8: 1, 16: 2, 24: 3, 32: 4, 61: 2, 80: 1, 160: 2 }[format];
  if (!width) throw new WfdbError("unsupported");
  return n * width;
}
function packedRange(start, count, format) {
  const pack = format === 212 ? 2 : format === 310 || format === 311 ? 3 : 1, first = Math.floor(start / pack) * pack, offset = encodedBytes(first, format);
  return {
    offset,
    bytes: encodedBytes(start + count, format) - offset,
    skip: start - first
  };
}
function decodeWfdbSamples(bytes, format, count, sampleOffset = 0) {
  if (!(bytes instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && bytes.buffer instanceof SharedArrayBuffer || !Number.isSafeInteger(count) || count < 0 || count > 16777216 || !Number.isSafeInteger(sampleOffset) || sampleOffset < 0 || sampleOffset > 2)
    throw new WfdbError("input");
  if (!wfdbSampleFormats.includes(format) || format === 0)
    throw new WfdbError("unsupported");
  if (bytes.length < encodedBytes(count + sampleOffset, format))
    throw new WfdbError("truncated");
  const out = new Int32Array(count), v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let k = 0; k < count; k++) {
    const i = k + sampleOffset;
    let n;
    switch (format) {
      case 8:
        n = v.getInt8(i);
        break;
      case 80:
        n = bytes[i] - 128;
        break;
      case 16:
        n = v.getInt16(i * 2, true);
        break;
      case 61:
        n = v.getInt16(i * 2, false);
        break;
      case 160:
        n = v.getUint16(i * 2, true) - 32768;
        break;
      case 24:
        n = (bytes[i * 3] | bytes[i * 3 + 1] << 8 | bytes[i * 3 + 2] << 16) << 8 >> 8;
        break;
      case 32:
        n = v.getInt32(i * 4, true);
        break;
      case 212: {
        const p = Math.floor(i / 2) * 3;
        n = i % 2 ? bytes[p + 2] | (bytes[p + 1] & 240) << 4 : bytes[p] | (bytes[p + 1] & 15) << 8;
        n = n << 20 >> 20;
        break;
      }
      case 310: {
        const p = Math.floor(i / 3) * 4, a = bytes[p] | (bytes[p + 1] ?? 0) << 8, b = (bytes[p + 2] ?? 0) | (bytes[p + 3] ?? 0) << 8;
        n = i % 3 === 0 ? a >> 1 & 1023 : i % 3 === 1 ? b >> 1 & 1023 : a >> 11 & 31 | (b >> 11 & 31) << 5;
        n = n << 22 >> 22;
        break;
      }
      case 311: {
        const p = Math.floor(i / 3) * 4, b = (bytes[p] ?? 0) | (bytes[p + 1] ?? 0) << 8 | (bytes[p + 2] ?? 0) << 16 | (bytes[p + 3] ?? 0) << 24;
        n = (b >> i % 3 * 10 & 1023) << 22 >> 22;
        break;
      }
      default:
        throw new WfdbError("unsupported");
    }
    out[k] = n;
  }
  return out;
}
function wfdbPhysical(channel, options = {}) {
  const s = channel.signal, calibrated = s.gain !== null && s.gain !== 0, gain = calibrated ? s.gain : options.useConventionalGain ? 200 : null, values = new Float64Array(channel.digital.length);
  for (let i = 0; i < values.length; i++)
    values[i] = channel.valid[i] && gain !== null ? (channel.digital[i] - s.baseline) / gain : NaN;
  return Object.freeze({
    values,
    unit: s.unit ?? null,
    conventionalUnit: "mV",
    calibrated,
    gain,
    baseline: s.baseline,
    rule: "(digital-baseline)/gain"
  });
}
function wfdbFrameTime(header, frame) {
  if (typeof frame !== "bigint") throw new WfdbError("input");
  const m = /^\+?(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(
    header.frameRateText
  );
  if (!m || !m[1] && !m[2]) throw new WfdbError("format");
  const exp = Number(m[3] ?? 0) - (m[2]?.length ?? 0);
  if (Math.abs(exp) > 1024) throw new WfdbError("bounds");
  let n = frame * (exp < 0 ? 10n ** BigInt(-exp) : 1n), d = BigInt((m[1] ?? "") + (m[2] ?? "")) * (exp > 0 ? 10n ** BigInt(exp) : 1n);
  if (d <= 0n) throw new WfdbError("format");
  let a = n < 0n ? -n : n, b = d;
  while (b) {
    const t = a % b;
    a = b;
    b = t;
  }
  return Object.freeze({ numerator: n / a, denominator: d / a });
}

// src/integrations/wfdb/reader.ts
import { binaryFile } from "./binary.js";

// src/integrations/wfdb/flac.ts
var wfdbFlacFormats = Object.freeze([508, 516, 524]);
function parseWfdbFlacInfo(bytes) {
  if (!(bytes instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && bytes.buffer instanceof SharedArrayBuffer)
    throw new WfdbError("input");
  if (bytes.length < 42) throw new WfdbError("truncated");
  if (bytes[0] !== 102 || bytes[1] !== 76 || bytes[2] !== 97 || bytes[3] !== 67 || (bytes[4] & 127) !== 0 || bytes[5] !== 0 || bytes[6] !== 0 || bytes[7] !== 34)
    throw new WfdbError("format");
  const raw = bytes.slice(0, 42), v = new DataView(raw.buffer), min = v.getUint16(8), max = v.getUint16(10), rate = raw[18] << 12 | raw[19] << 4 | raw[20] >> 4, channels = (raw[20] >> 1 & 7) + 1, bits = ((raw[20] & 1) << 4 | raw[21] >> 4) + 1;
  let samples = BigInt(raw[21] & 15);
  for (let i = 22; i < 26; i++) samples = samples << 8n | BigInt(raw[i]);
  if (min < 16 || max < min || bits < 4) throw new WfdbError("format");
  return Object.freeze({
    channels,
    bitsPerSample: bits,
    sampleRateHz: rate,
    samples: samples === 0n ? null : samples,
    minBlockSize: min,
    maxBlockSize: max,
    md5: raw.slice(26, 42),
    raw
  });
}

// src/integrations/wfdb/reader.ts
var safe = (n) => {
  if (n < 0n || n > BigInt(Number.MAX_SAFE_INTEGER))
    throw new WfdbError("bounds");
  return Number(n);
};
var source = (v) => {
  try {
    const s = v instanceof Uint8Array || typeof Blob !== "undefined" && v instanceof Blob ? binaryFile(v) : v;
    if (!s || typeof s.read !== "function" || !Number.isSafeInteger(s.size) || s.size < 0)
      throw new WfdbError("input");
    return s;
  } catch {
    throw new WfdbError("input");
  }
};
async function openWfdb(input, options = {}) {
  const l = wfdbLimits(options);
  let closed = false, busy = false, active, headerTotal = 0;
  const codecs = /* @__PURE__ */ new Set();
  let closing;
  const close = async () => {
    if (closing) return closing;
    closed = true;
    active?.abort();
    options.signal?.removeEventListener("abort", outerAbort);
    closing = Promise.allSettled(
      [...codecs].map((c) => Promise.resolve().then(() => c.close()))
    ).then(() => {
    });
    return closing;
  }, outerAbort = () => void close();
  options.signal?.addEventListener("abort", outerAbort, { once: true });
  const check = (s) => {
    if (s.aborted || options.signal?.aborted) throw new WfdbError("aborted");
    if (closed) throw new WfdbError("closed");
  };
  async function task(f, external) {
    if (closed) throw new WfdbError("closed");
    if (busy) throw new WfdbError("busy");
    if (external?.aborted || options.signal?.aborted) {
      await close();
      throw new WfdbError("aborted");
    }
    busy = true;
    const c = new AbortController();
    active = c;
    let rejectStop = () => {
    };
    const stopped = new Promise((_, reject) => rejectStop = reject), abort = () => {
      rejectStop(new WfdbError("aborted"));
      void close();
    }, own = () => rejectStop(
      new WfdbError(options.signal?.aborted ? "aborted" : "closed")
    );
    external?.addEventListener("abort", abort, { once: true });
    c.signal.addEventListener("abort", own, { once: true });
    const timer = setTimeout(() => {
      rejectStop(new WfdbError("timeout"));
      void close();
    }, l.timeoutMs);
    try {
      return await Promise.race([stopped, f(c.signal)]);
    } catch (e) {
      if (!(e instanceof WfdbError)) throw new WfdbError("io");
      throw e;
    } finally {
      clearTimeout(timer);
      external?.removeEventListener("abort", abort);
      c.signal.removeEventListener("abort", own);
      active = void 0;
      busy = false;
    }
  }
  async function range(src, start, n, s) {
    check(s);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(n) || start < 0 || n < 0 || start + n > src.size)
      throw new WfdbError("truncated");
    const b = await src.read(start, n, s);
    check(s);
    if (!(b instanceof Uint8Array) || b.length !== n || typeof SharedArrayBuffer !== "undefined" && b.buffer instanceof SharedArrayBuffer)
      throw new WfdbError("io");
    return b;
  }
  async function header(i, s) {
    if (!i || typeof i !== "object") throw new WfdbError("input");
    const src = source(i.header);
    if (src.size > l.maxHeaderBytes || (headerTotal += src.size) > Math.min(67108864, l.maxHeaderBytes * 16))
      throw new WfdbError("bounds");
    return parseWfdbHeader(await range(src, 0, src.size, s), options);
  }
  function frames(i, h) {
    const n = i.frames ?? h.frames;
    if (typeof n !== "bigint" || n < 0n || h.frames !== null && n !== h.frames)
      throw new WfdbError("input");
    safe(n);
    return n;
  }
  async function single(i, h, s, layout2 = false) {
    if (h.segmentCount !== null) throw new WfdbError("unsupported");
    const n = layout2 ? 0n : frames(i, h), groups = [], seen = /* @__PURE__ */ new Set();
    if (layout2 && (h.frames !== null || h.signals.some((v) => v.fileName !== "~" || v.format !== 0)))
      throw new WfdbError("format");
    for (const sig of h.signals) {
      if (!wfdbSampleFormats.includes(sig.format) && !wfdbFlacFormats.includes(sig.format))
        throw new WfdbError("unsupported");
      if (sig.fileName === "~" !== (sig.format === 0))
        throw new WfdbError("format");
      let g = groups.at(-1);
      if (!g || g.fileName !== sig.fileName) {
        if (seen.has(sig.fileName) && sig.format !== 0)
          throw new WfdbError("ambiguous");
        seen.add(sig.fileName);
        const src = sig.format === 0 ? void 0 : Object.hasOwn(i.files ?? {}, sig.fileName) ? source(i.files[sig.fileName]) : void 0;
        if (!src && sig.format !== 0) throw new WfdbError("missing");
        if (src && src.size > l.maxFileBytes) throw new WfdbError("bounds");
        g = {
          fileName: sig.fileName,
          format: sig.format,
          source: src,
          signals: [],
          spf: 0,
          offset: safe(sig.byteOffset)
        };
        groups.push(g);
      }
      if (g.format !== sig.format || g.offset !== safe(sig.byteOffset) || g.signals.length && g.signals[0].blockSize !== sig.blockSize)
        throw new WfdbError("format");
      g.signals.push(sig);
      g.spf += sig.samplesPerFrame;
    }
    for (const g of groups) {
      const total2 = safe(n) * g.spf;
      if (!Number.isSafeInteger(total2)) throw new WfdbError("bounds");
      if (wfdbFlacFormats.includes(g.format)) {
        const codec = i.flac ?? input.flac;
        if (!codec || typeof codec.open !== "function")
          throw new WfdbError("unsupported");
        const spf = g.signals[0].samplesPerFrame;
        if (g.signals.length > 8 || g.signals.some((v) => v.samplesPerFrame !== spf))
          throw new WfdbError("format");
        const info = parseWfdbFlacInfo(await range(g.source, 0, 42, s));
        if (info.channels !== g.signals.length || info.bitsPerSample > g.format - 500)
          throw new WfdbError("format");
        const needed = n * BigInt(spf) + BigInt(g.offset);
        if (info.samples !== null && needed > info.samples)
          throw new WfdbError("truncated");
        const stream = await codec.open({
          fileName: g.fileName,
          source: g.source,
          info,
          signal: s,
          maxReadBytes: l.maxReadBytes
        });
        if (!stream || typeof stream.read !== "function" || typeof stream.close !== "function")
          throw new WfdbError("input");
        if (closed || s.aborted) {
          await stream.close();
          check(s);
        }
        codecs.add(stream);
        g.flac = { stream, info };
        continue;
      }
      if (g.source && g.offset + encodedBytes(total2, g.format) > g.source.size)
        throw new WfdbError("truncated");
    }
    return { header: h, frames: n, groups };
  }
  let root, records, total, layout;
  try {
    await task(async (s) => {
      root = await header(input, s);
      records = /* @__PURE__ */ new Map();
      if (root.segmentCount === null) {
        const r = await single(input, root, s);
        records.set(root.recordName, r);
        total = r.frames;
        layout = "single";
        return;
      }
      total = root.segments.reduce((n, v) => n + v.frames, 0n);
      safe(total);
      if (input.frames !== void 0 && input.frames !== total)
        throw new WfdbError("format");
      layout = root.segments[0]?.layout ? "variable" : "fixed";
      for (const seg of root.segments) {
        check(s);
        if (seg.gap) {
          if (seg.layout) throw new WfdbError("format");
          continue;
        }
        if (records.has(seg.recordName)) {
          if (records.get(seg.recordName).frames !== seg.frames)
            throw new WfdbError("format");
          continue;
        }
        const child = Object.hasOwn(input.segments ?? {}, seg.recordName) ? input.segments[seg.recordName] : void 0;
        if (!child) throw new WfdbError("missing");
        const h = await header(child, s);
        if (h.recordName !== seg.recordName || h.frameRateHz !== root.frameRateHz || h.segmentCount !== null)
          throw new WfdbError("format");
        const r = await single(
          { ...child, frames: seg.frames },
          h,
          s,
          seg.layout
        );
        if (r.frames !== seg.frames) throw new WfdbError("format");
        records.set(seg.recordName, r);
      }
      const reference = layout === "variable" ? records.get(root.segments[0].recordName) : [...records.values()][0];
      if (!reference || reference.header.signalCount !== root.signalCount)
        throw new WfdbError("format");
      if (layout === "fixed")
        for (const r of records.values()) {
          if (r.header.signalCount !== root.signalCount)
            throw new WfdbError("format");
          for (let i = 0; i < root.signalCount; i++)
            for (const k of [
              "gain",
              "baseline",
              "unit",
              "adcResolution",
              "adcZero",
              "description",
              "samplesPerFrame"
            ])
              if (r.header.signals[i][k] !== reference.header.signals[i][k])
                throw new WfdbError("format");
        }
    });
  } catch (e) {
    await close();
    throw e;
  }
  const manifest = Object.freeze({
    header: root,
    frames: total,
    layout,
    segments: Object.freeze(
      root.segments.map(
        (segment) => Object.freeze({
          segment,
          header: records.get(segment.recordName)?.header
        })
      )
    ),
    maxReadBytes: l.maxReadBytes
  });
  async function groupRead(g, start, count, s) {
    const channels = g.signals.map((signal) => ({
      signal,
      digital: new Int32Array(count * signal.samplesPerFrame),
      valid: new Uint8Array(count * signal.samplesPerFrame),
      sampleRateHz: manifest.header.frameRateHz * signal.samplesPerFrame,
      startSample: BigInt(start) * BigInt(signal.samplesPerFrame),
      alignment: "stored"
    }));
    if (g.format === 0) return { channels, raw: void 0 };
    if (g.flac) {
      const spf = g.signals[0].samplesPerFrame, first = BigInt(start) * BigInt(spf) + BigInt(g.offset), samples = count * spf;
      const data = await g.flac.stream.read(first, samples, s);
      check(s);
      if (!(data instanceof Int32Array) || data.length !== count * g.spf || typeof SharedArrayBuffer !== "undefined" && data.buffer instanceof SharedArrayBuffer)
        throw new WfdbError("io");
      const bound = 2 ** (g.flac.info.bitsPerSample - 1), bad = sentinel(g.format);
      for (let j = 0; j < channels.length; j++)
        for (let t = 0; t < samples; t++) {
          const v = data[t * channels.length + j];
          if (v < -bound || v >= bound) throw new WfdbError("format");
          channels[j].digital[t] = v;
          channels[j].valid[t] = v === bad ? 0 : 1;
        }
      return {
        channels,
        raw: void 0,
        compressed: Object.freeze({
          fileName: g.fileName,
          format: g.format,
          info: g.flac.info,
          startSample: first,
          sampleCount: samples,
          integrity: "decoder-validated-range"
        })
      };
    }
    const r = packedRange(start * g.spf, count * g.spf, g.format), raw = await range(g.source, g.offset + r.offset, r.bytes, s), decoded = decodeWfdbSamples(raw, g.format, count * g.spf, r.skip);
    let accum = g.signals.map((v) => v.initialValue);
    if (g.format === 8) {
      const cached = g.rolling && g.rolling.frame <= start ? g.rolling : void 0;
      let from = cached?.frame ?? 0;
      accum = cached ? cached.values.slice() : accum;
      const replay = (start - from) * g.spf;
      if (replay > l.maxReplayBytes) throw new WfdbError("seek");
      const batch = Math.max(1, Math.floor(65536 / g.spf));
      while (from < start) {
        check(s);
        const n = Math.min(batch, start - from), b = await range(g.source, g.offset + from * g.spf, n * g.spf, s);
        let p2 = 0;
        for (let f = 0; f < n; f++)
          for (let j = 0; j < g.signals.length; j++)
            for (let k = 0; k < g.signals[j].samplesPerFrame; k++) {
              accum[j] += b[p2++] << 24 >> 24;
              if (accum[j] < -2147483648 || accum[j] > 2147483647)
                throw new WfdbError("bounds");
            }
        from += n;
      }
    }
    let p = 0;
    for (let f = 0; f < count; f++)
      for (let j = 0; j < channels.length; j++) {
        const c = channels[j], bad = sentinel(g.format);
        for (let k = 0; k < c.signal.samplesPerFrame; k++) {
          let v = decoded[p++];
          if (g.format === 8) {
            v = accum[j] += v;
            if (v < -2147483648 || v > 2147483647)
              throw new WfdbError("bounds");
          }
          const at = f * c.signal.samplesPerFrame + k;
          c.digital[at] = v;
          c.valid[at] = bad === null || v !== bad ? 1 : 0;
        }
      }
    if (g.format === 8) g.rolling = { frame: start + count, values: accum };
    return {
      channels,
      raw: Object.freeze({
        fileName: g.fileName,
        offset: g.offset + r.offset,
        sampleOffset: r.skip,
        bytes: raw
      })
    };
  }
  function budget(r, start, count) {
    let bytes = 0;
    for (const g of r.groups) {
      const n = count * g.spf;
      if (!Number.isSafeInteger(n) || n > 16777216)
        throw new WfdbError("bounds");
      bytes += n * 9;
      if (g.format !== 0 && !g.flac)
        bytes += packedRange(start * g.spf, n, g.format).bytes;
    }
    return bytes;
  }
  async function read(request, s) {
    const start = request?.startFrame ?? 0n, count = request?.frameCount;
    if (typeof start !== "bigint" || start < 0n || !Number.isSafeInteger(count) || count < 0 || start + BigInt(count) > manifest.frames)
      throw new WfdbError("bounds");
    if (count === 0)
      return Object.freeze({
        startFrame: start,
        frameCount: 0,
        parts: Object.freeze([])
      });
    const selections = [];
    if (manifest.layout === "single") {
      selections.push({
        r: records.get(root.recordName),
        index: null,
        global: start,
        local: start,
        n: count
      });
    } else {
      let at = 0n;
      for (const seg of root.segments) {
        const end = at + seg.frames, lo = start > at ? start : at, hi = start + BigInt(count) < end ? start + BigInt(count) : end;
        if (hi > lo)
          selections.push({
            r: seg.gap ? void 0 : records.get(seg.recordName),
            index: seg.index,
            global: lo,
            local: lo - at,
            n: Number(hi - lo)
          });
        at = end;
      }
    }
    let cost = 0;
    for (const v of selections)
      if (v.r) cost += budget(v.r, safe(v.local), v.n);
    if (cost > l.maxReadBytes) throw new WfdbError("bounds");
    const parts = [];
    for (const v of selections) {
      check(s);
      if (!v.r) {
        parts.push(
          Object.freeze({
            kind: "gap",
            segmentIndex: v.index,
            startFrame: v.global,
            frameCount: v.n,
            missing: true
          })
        );
        continue;
      }
      const channels = [], raw = [], compressed = [];
      for (const g of v.r.groups) {
        const out = await groupRead(g, safe(v.local), v.n, s);
        channels.push(...out.channels);
        if (out.raw) raw.push(out.raw);
        if (out.compressed) compressed.push(out.compressed);
      }
      parts.push(
        Object.freeze({
          kind: "signals",
          recordName: v.r.header.recordName,
          segmentIndex: v.index,
          startFrame: v.global,
          localStartFrame: v.local,
          frameCount: v.n,
          header: v.r.header,
          channels: Object.freeze(channels),
          raw: Object.freeze(raw),
          ...compressed.length ? { compressed: Object.freeze(compressed) } : {}
        })
      );
    }
    return Object.freeze({
      startFrame: start,
      frameCount: count,
      parts: Object.freeze(parts)
    });
  }
  return Object.freeze({
    manifest,
    get closed() {
      return closed;
    },
    close,
    readSignals(request) {
      return task((s) => read(request, s), request?.signal);
    },
    verifyChecksums(external) {
      return task(async (s) => {
        const out = [];
        for (const r of records.values()) {
          if (r.frames === 0n) continue;
          const sums = new Int32Array(r.header.signalCount);
          let at = 0n;
          const per = r.groups.reduce((n, g) => n + g.spf * 16, 0), batch = Math.min(
            16384,
            Math.floor(l.maxReadBytes / Math.max(1, per))
          );
          if (batch < 1) throw new WfdbError("bounds");
          while (at < r.frames) {
            const n = Number(
              r.frames - at < BigInt(batch) ? r.frames - at : BigInt(batch)
            );
            for (const g of r.groups) {
              const { channels } = await groupRead(g, safe(at), n, s);
              for (const c of channels)
                for (const v of c.digital)
                  sums[c.signal.index] = sums[c.signal.index] + v << 16 >> 16;
            }
            at += BigInt(n);
          }
          for (const sig of r.header.signals) {
            const expected = sig.checksum, actual = sums[sig.index];
            out.push(
              Object.freeze({
                recordName: r.header.recordName,
                signalIndex: sig.index,
                expected,
                actual,
                status: sig.format === 0 ? "not-applicable" : r.header.frames === null ? "length-unspecified" : expected === null ? "absent" : expected === actual ? "match" : "mismatch"
              })
            );
          }
        }
        return Object.freeze(out);
      }, external);
    }
  });
}

// src/integrations/wfdb/annotations.ts
import { binaryFile as binaryFile2 } from "./binary.js";
var wfdbAnnotationLabels = Object.freeze(
  Object.fromEntries(
    [
      [1, "N", "NORMAL"],
      [2, "L", "LBBB"],
      [3, "R", "RBBB"],
      [4, "a", "ABERR"],
      [5, "V", "PVC"],
      [6, "F", "FUSION"],
      [7, "J", "NPC"],
      [8, "A", "APC"],
      [9, "S", "SVPB"],
      [10, "E", "VESC"],
      [11, "j", "NESC"],
      [12, "/", "PACE"],
      [13, "Q", "UNKNOWN"],
      [14, "~", "NOISE"],
      [16, "|", "ARFCT"],
      [18, "s", "STCH"],
      [19, "T", "TCH"],
      [20, "*", "SYSTOLE"],
      [21, "D", "DIASTOLE"],
      [22, '"', "NOTE"],
      [23, "=", "MEASURE"],
      [24, "p", "PWAVE"],
      [25, "B", "BBB"],
      [26, "^", "PACESP"],
      [27, "t", "TWAVE"],
      [28, "+", "RHYTHM"],
      [29, "u", "UWAVE"],
      [30, "?", "LEARN"],
      [31, "!", "FLWAV"],
      [32, "[", "VFON"],
      [33, "]", "VFOFF"],
      [34, "e", "AESC"],
      [35, "n", "SVESC"],
      [36, "@", "LINK"],
      [37, "x", "NAPC"],
      [38, "f", "PFUS"],
      [39, "(", "WFON"],
      [40, ")", "WFOFF"],
      [41, "r", "RONT"]
    ].map(([code, symbol, name]) => [
      code,
      Object.freeze({
        code,
        symbol,
        name
      })
    ])
  )
);
async function* readWfdbAnnotations(input, options = {}) {
  if (!options || typeof options !== "object" || Array.isArray(options))
    throw new WfdbError("input");
  const maxFile = limit(options.maxFileBytes, 34359738368, 1099511627776), maxCount = limit(options.maxAnnotations, 1e7, 1e8), maxRecord = limit(options.maxAnnotationBytes, 65536, 1048576);
  let src;
  try {
    src = input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob ? binaryFile2(input) : input;
  } catch {
    throw new WfdbError("input");
  }
  if (!src || typeof src.read !== "function" || !Number.isSafeInteger(src.size) || src.size < 0)
    throw new WfdbError("input");
  if (src.size > maxFile) throw new WfdbError("bounds");
  let buffer = new Uint8Array();
  let pos = 0, begin = 0, at = 0, sample = 0n, num = 0, channel = 0, count = 0, declared;
  const check = () => {
    if (options.signal?.aborted) throw new WfdbError("aborted");
  };
  async function bytes(n) {
    check();
    if (pos + n > src.size) throw new WfdbError("truncated");
    const out = new Uint8Array(n);
    let done = 0;
    while (done < n) {
      if (pos < begin || pos >= begin + buffer.length) {
        begin = pos;
        try {
          buffer = await src.read(
            pos,
            Math.min(32768, src.size - pos),
            options.signal
          );
        } catch (e) {
          throw e instanceof WfdbError ? e : new WfdbError("io");
        }
        check();
        if (!(buffer instanceof Uint8Array) || buffer.length !== Math.min(32768, src.size - pos) || typeof SharedArrayBuffer !== "undefined" && buffer.buffer instanceof SharedArrayBuffer)
          throw new WfdbError("io");
      }
      const k = Math.min(n - done, buffer.length - (pos - begin));
      out.set(buffer.subarray(pos - begin, pos - begin + k), done);
      done += k;
      pos += k;
    }
    return out;
  }
  let next;
  while (true) {
    check();
    const start = pos - (next ? 2 : 0), chunks2 = [], push = (b) => {
      at += b.length;
      if (at > maxRecord) throw new WfdbError("bounds");
      chunks2.push(b);
    };
    at = 0;
    let word = next ?? await bytes(2);
    next = void 0;
    push(word);
    const modifiers = [];
    while (word[1] >> 2 === 59) {
      if ((word[0] | (word[1] & 3) << 8) !== 0) throw new WfdbError("format");
      const b = await bytes(4);
      push(b);
      const delta = BigInt((b[0] | b[1] << 8) << 16 | (b[2] | b[3] << 8));
      sample += delta;
      modifiers.push({ kind: "skip", delta });
      word = await bytes(2);
      push(word);
    }
    const code = word[1] >> 2, dt = word[0] | (word[1] & 3) << 8;
    if (code === 0 && dt === 0) {
      if (chunks2.length !== 1) throw new WfdbError("format");
      const trailing = src.size - pos;
      while (pos < src.size) {
        const b = await bytes(Math.min(32768, src.size - pos));
        if (b.some((v) => v !== 0)) throw new WfdbError("format");
      }
      yield Object.freeze({
        kind: "end",
        complete: true,
        offset: start,
        raw: word,
        trailingPaddingBytes: trailing
      });
      return;
    }
    if (code >= 59) throw new WfdbError("format");
    sample += BigInt(dt);
    const current = sample, auxiliary = [];
    let subtype = 0;
    while (true) {
      const b = await bytes(2), c = b[1] >> 2, value = b[0] | (b[1] & 3) << 8;
      if (c < 59) {
        next = b;
        break;
      }
      push(b);
      if (c === 59) {
        if (value !== 0) throw new WfdbError("format");
        const b2 = await bytes(4);
        push(b2);
        const delta = BigInt(
          (b2[0] | b2[1] << 8) << 16 | (b2[2] | b2[3] << 8)
        );
        sample += delta;
        modifiers.push({ kind: "skip", delta });
      } else if (c === 60 || c === 61 || c === 62) {
        const val = c === 62 ? b[0] : b[0] << 24 >> 24;
        if (c === 60) num = val;
        else if (c === 61) subtype = val;
        else channel = val;
        modifiers.push({
          kind: c === 60 ? "num" : c === 61 ? "subtype" : "channel",
          value: val
        });
      } else {
        const n = b[0], p = await bytes(n + n % 2);
        push(p);
        const raw2 = p.slice(0, n), latin1 = Array.from(raw2, (v) => String.fromCharCode(v)).join("");
        auxiliary.push(
          Object.freeze({
            bytes: raw2,
            latin1,
            padding: n % 2 ? p[n] : void 0
          })
        );
        if (code === 22 && current === 0n) {
          const m = /^## time resolution: (\d+(?:\.\d*)?)$/.exec(latin1);
          if (m) {
            const rate = Number(m[1]);
            if (!Number.isFinite(rate) || rate <= 0)
              throw new WfdbError("format");
            declared = rate;
          }
        }
      }
    }
    if (++count > maxCount) throw new WfdbError("bounds");
    const raw = new Uint8Array(at);
    let offset = 0;
    for (const c of chunks2) {
      raw.set(c, offset);
      offset += c.length;
    }
    yield Object.freeze({
      kind: "annotation",
      sample: current,
      code,
      subtype,
      channel,
      num,
      auxiliary: Object.freeze(auxiliary),
      modifiers: Object.freeze(modifiers.map((m) => Object.freeze(m))),
      declaredTimeResolutionHz: declared,
      raw,
      offset: start
    });
  }
}

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/wfdb/device.ts
function wfdbDevice(options) {
  if (typeof options?.open !== "function") throw new WfdbError("input");
  const batch = limit(options.batchFrames, 1024, 1048576);
  let active, opening = false;
  const connection = (ctx) => {
    if (ctx.signal.aborted) throw new WfdbError("aborted");
    if (!ctx.session || ctx.session !== active || ctx.session.closed)
      throw new WfdbError("closed");
    return ctx.session;
  };
  const read = async (request, ctx) => {
    const c = connection(ctx), abort = () => void c.close().catch(() => {
    });
    ctx.signal.addEventListener("abort", abort, { once: true });
    try {
      const out = await c.readSignals(request);
      connection(ctx);
      return healthReading(out);
    } finally {
      ctx.signal.removeEventListener("abort", abort);
    }
  };
  return Object.freeze({
    id: "wfdb",
    transport: "file",
    api: Object.freeze({ connection: () => active }),
    async setup(input, ctx) {
      if (opening || active && !active.closed) throw new WfdbError("busy");
      opening = true;
      try {
        if (ctx.signal.aborted) throw new WfdbError("aborted");
        const c = await options.open(input, ctx.signal);
        if (ctx.signal.aborted) {
          await c.close();
          throw new WfdbError("aborted");
        }
        active = c;
        return healthReady(c);
      } finally {
        opening = false;
      }
    },
    async disconnect(ctx) {
      await ctx.session?.close();
    },
    getEvents: read,
    streams: Object.freeze({
      async *events(request, ctx) {
        const c = connection(ctx);
        let start = request?.startFrame ?? 0n, left = request?.frames ?? c.manifest.frames - start;
        if (typeof start !== "bigint" || typeof left !== "bigint" || start < 0n || left < 0n || start + left > c.manifest.frames)
          throw new WfdbError("bounds");
        const headers = [
          c.manifest.header,
          ...c.manifest.segments.flatMap((v) => v.header ? [v.header] : [])
        ], cost = Math.max(
          1,
          ...headers.map(
            (h) => h.signals.reduce((n, s) => n + s.samplesPerFrame * 16 + 4, 0)
          )
        ), size = Math.min(batch, Math.floor(c.manifest.maxReadBytes / cost));
        if (size < 1) throw new WfdbError("bounds");
        while (left > 0n) {
          const n = Number(left < BigInt(size) ? left : BigInt(size));
          yield await read({ startFrame: start, frameCount: n }, ctx);
          start += BigInt(n);
          left -= BigInt(n);
        }
      }
    })
  });
}

// src/integrations/wfdb/aha.ts
import { binaryFile as binaryFile3 } from "./binary.js";
var mappings = Object.freeze({
  E: 10,
  F: 6,
  N: 1,
  O: 22,
  P: 12,
  Q: 13,
  R: 41,
  U: 14,
  V: 5,
  "[": 32,
  "]": 33
});
async function* readWfdbAhaAnnotations(input, options) {
  if (!options || !["aha-distribution", "aha-wfdb"].includes(options.format))
    throw new WfdbError("input");
  const maxFile = limit(options.maxFileBytes, 34359738368, 1099511627776), maxCount = limit(options.maxAnnotations, 1e7, 1e8), maxRecord = limit(options.maxAnnotationBytes, 65536, 1048576);
  let src;
  try {
    src = input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob ? binaryFile3(input) : input;
  } catch {
    throw new WfdbError("input");
  }
  if (!src || typeof src.read !== "function" || !Number.isSafeInteger(src.size) || src.size < 0)
    throw new WfdbError("input");
  if (src.size > maxFile || maxRecord < 16) throw new WfdbError("bounds");
  let pos = 0, begin = 0, buffer = new Uint8Array(), count = 0;
  const check = () => {
    if (options.signal?.aborted) throw new WfdbError("aborted");
  };
  async function bytes(n) {
    check();
    if (pos + n > src.size) throw new WfdbError("truncated");
    const out = new Uint8Array(n);
    let done = 0;
    while (done < n) {
      if (pos < begin || pos >= begin + buffer.length) {
        begin = pos;
        const length = Math.min(32768, src.size - pos);
        try {
          buffer = await src.read(pos, length, options.signal);
        } catch (e) {
          throw e instanceof WfdbError ? e : new WfdbError("io");
        }
        check();
        if (!(buffer instanceof Uint8Array) || buffer.length !== length || typeof SharedArrayBuffer !== "undefined" && buffer.buffer instanceof SharedArrayBuffer)
          throw new WfdbError("io");
      }
      const k = Math.min(n - done, buffer.length - (pos - begin));
      out.set(buffer.subarray(pos - begin, pos - begin + k), done);
      pos += k;
      done += k;
    }
    return out;
  }
  while (true) {
    const offset = pos, first = await bytes(1);
    if (first[0] === 255) {
      const trailing = src.size - pos;
      while (pos < src.size) {
        const b = await bytes(Math.min(32768, src.size - pos));
        if (b.some((v2) => v2 !== 255)) throw new WfdbError("format");
      }
      yield Object.freeze({
        kind: "end",
        complete: true,
        offset,
        raw: first,
        trailingPaddingBytes: trailing
      });
      return;
    }
    if (++count > maxCount) throw new WfdbError("bounds");
    const raw = new Uint8Array(16);
    raw[0] = first[0];
    raw.set(await bytes(15), 1);
    const v = new DataView(raw.buffer), code = raw[1], symbol = String.fromCharCode(code), time = BigInt(v.getUint16(2, true) << 16 | v.getUint16(4, true));
    const common = {
      kind: "aha-annotation",
      code,
      symbol,
      mappedWfdbCode: mappings[symbol] ?? null,
      serial: v.getUint16(6, true),
      unused: raw[0],
      offset,
      raw
    };
    if (options.format === "aha-distribution")
      yield Object.freeze({
        ...common,
        format: "aha-distribution",
        time,
        timeUnit: "milliseconds",
        reserved: raw.slice(8)
      });
    else
      yield Object.freeze({
        ...common,
        format: "aha-wfdb",
        time,
        timeUnit: "sample-intervals",
        subtype: v.getInt8(8),
        nativeWfdbCode: raw[9],
        auxiliary: raw.slice(10, 16)
      });
  }
}

// src/integrations/wfdb/events.ts
function openWfdbAnnotations(input, options) {
  if (!options || !["wfdb", "aha-distribution", "aha-wfdb"].includes(options.format) || typeof options.clockId !== "string" || !options.clockId.length || options.clockId.length > 256 || /[\x00-\x1f\x7f]/.test(options.clockId) || options.sampleRateHz !== void 0 && (!Number.isFinite(options.sampleRateHz) || options.sampleRateHz <= 0))
    throw new WfdbError("input");
  const format = options.format, clockId = options.clockId, rate = options.sampleRateHz, lifetime = options.signal, maxBytes = limit(options.maxReadBytes, 8388608, 67108864), timeout = limit(options.timeoutMs, 3e4, 12e4), controller = new AbortController();
  const nativeOptions = {
    maxFileBytes: options.maxFileBytes,
    maxAnnotations: options.maxAnnotations,
    maxAnnotationBytes: options.maxAnnotationBytes,
    signal: controller.signal
  };
  const iterator = format === "wfdb" ? readWfdbAnnotations(input, nativeOptions) : readWfdbAhaAnnotations(input, { ...nativeOptions, format });
  let closed = false, busy = false, done = false, failure, pending, rejectActive;
  function stop(code) {
    if (closed) return;
    closed = true;
    failure = code;
    rejectActive?.(new WfdbError(code));
    controller.abort();
    lifetime?.removeEventListener("abort", abort);
    void iterator.return(void 0).catch(() => {
    });
    pending = void 0;
  }
  const abort = () => stop("aborted");
  lifetime?.addEventListener("abort", abort, { once: true });
  if (lifetime?.aborted) abort();
  function project(a) {
    if (a.kind === "annotation") {
      if (rate !== void 0 && a.declaredTimeResolutionHz !== void 0 && rate !== a.declaredTimeResolutionHz)
        throw new WfdbError("ambiguous");
      const hz = a.declaredTimeResolutionHz ?? rate;
      return Object.freeze({
        clock: Object.freeze({
          kind: "sample",
          index: a.sample,
          clockId,
          ...hz === void 0 ? {} : { sampleRateHz: hz }
        }),
        code: Object.freeze({ system: "wfdb", value: a.code }),
        channel: a.channel
      });
    }
    return Object.freeze({
      clock: Object.freeze(
        a.format === "aha-distribution" ? { kind: "device", value: a.time, unit: "ms", clockId } : {
          kind: "sample",
          index: a.time,
          clockId,
          ...rate === void 0 ? {} : { sampleRateHz: rate }
        }
      ),
      code: Object.freeze({ system: "aha", value: a.code })
    });
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    async close() {
      stop("closed");
    },
    async read(request = {}) {
      if (failure) throw new WfdbError(failure);
      if (closed) throw new WfdbError("closed");
      if (busy) throw new WfdbError("busy");
      if (!request || typeof request !== "object" || Array.isArray(request))
        throw new WfdbError("input");
      const size = limit(request.limit, 128, 4096);
      if (request.signal?.aborted) {
        stop("aborted");
        throw new WfdbError("aborted");
      }
      if (done)
        return Object.freeze({
          data: Object.freeze({ events: Object.freeze([]) }),
          raw: Object.freeze([]),
          done: true
        });
      busy = true;
      const deadline = performance.now() + timeout;
      const stopped = new Promise((_, reject) => {
        rejectActive = reject;
      }), cancel = () => stop("aborted"), timer = setTimeout(() => stop("timeout"), timeout);
      request.signal?.addEventListener("abort", cancel, { once: true });
      async function batch() {
        const raw = [], events = [];
        let used = 0;
        for (let i = 0; i < size; i++) {
          if (closed) throw new WfdbError(failure ?? "closed");
          const next = pending ?? await iterator.next();
          if (closed) throw new WfdbError(failure ?? "closed");
          if (performance.now() >= deadline) {
            stop("timeout");
            throw new WfdbError("timeout");
          }
          pending = void 0;
          if (next.done) {
            if (!done) throw new WfdbError("truncated");
            break;
          }
          const cost = next.value.raw.length * 32 + 1024;
          if (used + cost > maxBytes) {
            pending = next;
            if (!raw.length) throw new WfdbError("bounds");
            break;
          }
          used += cost;
          raw.push(next.value);
          if (next.value.kind === "end") {
            done = true;
            break;
          }
          events.push(project(next.value));
        }
        return Object.freeze({
          data: Object.freeze({ events: Object.freeze(events) }),
          raw: Object.freeze(raw),
          done
        });
      }
      try {
        return await Promise.race([stopped, batch()]);
      } catch (e) {
        failure = e instanceof WfdbError ? e.code : "io";
        throw new WfdbError(failure);
      } finally {
        clearTimeout(timer);
        request.signal?.removeEventListener("abort", cancel);
        rejectActive = void 0;
        busy = false;
      }
    }
  });
}

// src/integrations/wfdb/export.ts
function settings(o) {
  if (!o || typeof o !== "object" || Array.isArray(o))
    throw new WfdbError("input");
  return {
    maxFile: limit(o.maxFileBytes, 34359738368, 1099511627776),
    maxCount: limit(o.maxAnnotations, 1e7, 1e8),
    maxRecord: limit(o.maxAnnotationBytes, 65536, 1048576),
    chunk: limit(o.chunkBytes, 65536, 1048576, 16),
    check() {
      if (o.signal?.aborted) throw new WfdbError("aborted");
    }
  };
}
function scalar(n, min, max) {
  if (typeof n !== "number" || !Number.isInteger(n))
    throw new WfdbError("input");
  if (n < min || n > max) throw new WfdbError("bounds");
  return n;
}
function nativeBytes(b) {
  if (!(b instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && b.buffer instanceof SharedArrayBuffer)
    throw new WfdbError("input");
}
function iterable(v) {
  if (!v || typeof v[Symbol.asyncIterator] !== "function" && typeof v[Symbol.iterator] !== "function")
    throw new WfdbError("input");
}
function pdp(v, at, n) {
  v.setUint16(at, n >>> 16, true);
  v.setUint16(at + 2, n & 65535, true);
}
async function* chunks(input, o) {
  const l = settings(o);
  let buffer = new Uint8Array(l.chunk), used = 0, total = 0;
  try {
    for await (const bytes of input) {
      l.check();
      if (total + bytes.length > l.maxFile) throw new WfdbError("bounds");
      total += bytes.length;
      let at = 0;
      while (at < bytes.length) {
        l.check();
        const n = Math.min(bytes.length - at, buffer.length - used);
        buffer.set(bytes.subarray(at, at + n), used);
        at += n;
        used += n;
        if (used === buffer.length) {
          yield buffer;
          l.check();
          buffer = new Uint8Array(l.chunk);
          used = 0;
        }
      }
    }
    l.check();
    if (used) yield buffer.slice(0, used);
  } catch (e) {
    throw e instanceof WfdbError ? e : new WfdbError("io");
  }
}
async function* encodeWfdbAnnotations(input, options = {}) {
  const l = settings(options);
  iterable(input);
  async function* records() {
    let previous = 0n, channel = 0, num = 0, count = 0;
    const maxSkip = 2147483647n;
    for await (const a of input) {
      l.check();
      if (++count > l.maxCount) throw new WfdbError("bounds");
      if (!a || typeof a !== "object" || typeof a.sample !== "bigint")
        throw new WfdbError("input");
      const sample = a.sample, code = scalar(a.code, 0, 58), sub = scalar(a.subtype ?? 0, -128, 127), ch = scalar(a.channel ?? 0, 0, 255), number2 = scalar(a.num ?? 0, -128, 127);
      const delta = sample - previous;
      const direct = code !== 0 && delta >= 0n && delta <= 1023n;
      let remainder = direct ? 0n : delta - (code === 0 ? 1n : 0n);
      const skipCount = (remainder < 0n ? -remainder : remainder) + maxSkip - 1n;
      const skips = skipCount / maxSkip;
      let size = 2 + (sub ? 2 : 0) + (ch !== channel ? 2 : 0) + (number2 !== num ? 2 : 0);
      if (skips * 6n + BigInt(size) > BigInt(l.maxRecord))
        throw new WfdbError("bounds");
      size += Number(skips) * 6;
      const aux = a.auxiliary ?? [];
      if (!Array.isArray(aux)) throw new WfdbError("input");
      for (const field of aux) {
        if (!field || typeof field !== "object") throw new WfdbError("input");
        nativeBytes(field.bytes);
        if (field.bytes.length > 255) throw new WfdbError("bounds");
        if (field.padding !== void 0) {
          scalar(field.padding, 0, 255);
          if (!(field.bytes.length % 2)) throw new WfdbError("input");
        }
        size += 2 + field.bytes.length + field.bytes.length % 2;
        if (size > l.maxRecord) throw new WfdbError("bounds");
      }
      const raw = new Uint8Array(size), v = new DataView(raw.buffer);
      let at = 0;
      const word = (code2, value) => {
        v.setUint16(at, code2 << 10 | value, true);
        at += 2;
      };
      while (remainder !== 0n) {
        const step = remainder > maxSkip ? maxSkip : remainder < -maxSkip ? -maxSkip : remainder;
        word(59, 0);
        pdp(v, at, Number(step));
        at += 4;
        remainder -= step;
      }
      word(code, direct ? Number(delta) : code === 0 ? 1 : 0);
      if (sub) word(61, sub & 255);
      if (ch !== channel) word(62, ch);
      if (number2 !== num) word(60, number2 & 255);
      for (const field of aux) {
        word(63, field.bytes.length);
        raw.set(field.bytes, at);
        at += field.bytes.length;
        if (field.bytes.length % 2) raw[at++] = field.padding ?? 0;
      }
      previous = sample;
      channel = ch;
      num = number2;
      yield raw;
    }
    l.check();
    yield Uint8Array.of(0, 0);
  }
  yield* chunks(records(), options);
}
async function* encodeWfdbAhaAnnotations(input, options) {
  const l = settings(options);
  iterable(input);
  if (!["aha-distribution", "aha-wfdb"].includes(options.format))
    throw new WfdbError("input");
  async function* records() {
    let count = 0;
    for await (const a of input) {
      l.check();
      if (++count > l.maxCount || l.maxRecord < 16)
        throw new WfdbError("bounds");
      if (!a || typeof a !== "object" || a.format !== options.format || typeof a.time !== "bigint")
        throw new WfdbError("input");
      if (a.time < -2147483648n || a.time > 2147483647n)
        throw new WfdbError("bounds");
      const raw = new Uint8Array(16), v = new DataView(raw.buffer);
      raw[0] = scalar(a.unused ?? 0, 0, 254);
      raw[1] = scalar(a.code, 0, 255);
      pdp(v, 2, Number(a.time));
      v.setUint16(6, scalar(a.serial ?? count % 65536, 0, 65535), true);
      if (a.format === "aha-distribution") {
        if (a.timeUnit !== "milliseconds") throw new WfdbError("input");
        if (a.reserved !== void 0) {
          nativeBytes(a.reserved);
          if (a.reserved.length !== 8) throw new WfdbError("bounds");
          raw.set(a.reserved, 8);
        }
      } else {
        if (a.timeUnit !== "sample-intervals") throw new WfdbError("input");
        raw[8] = scalar(a.subtype ?? 0, -128, 127) & 255;
        raw[9] = scalar(a.nativeWfdbCode, 0, 255);
        if (a.auxiliary !== void 0) {
          nativeBytes(a.auxiliary);
          if (a.auxiliary.length > 6) throw new WfdbError("bounds");
          raw.set(a.auxiliary, 10);
        }
      }
      yield raw;
    }
    l.check();
    yield new Uint8Array(1024 - count * 16 % 1024).fill(255);
  }
  yield* chunks(records(), options);
}
async function* copyWfdbAnnotations(input, options) {
  const l = settings(options);
  if (!["wfdb", "aha-distribution", "aha-wfdb"].includes(options.format))
    throw new WfdbError("input");
  async function* records() {
    const events = options.format === "wfdb" ? readWfdbAnnotations(input, options) : readWfdbAhaAnnotations(input, {
      ...options,
      format: options.format
    });
    for await (const event of events) {
      l.check();
      yield event.raw;
      if (event.kind === "end") {
        let left = event.trailingPaddingBytes;
        while (left) {
          l.check();
          const n = Math.min(left, l.chunk);
          yield new Uint8Array(n).fill(options.format === "wfdb" ? 0 : 255);
          left -= n;
        }
        return;
      }
    }
    throw new WfdbError("truncated");
  }
  yield* chunks(records(), options);
}
export {
  WfdbError,
  copyWfdbAnnotations,
  decodeWfdbSamples,
  encodeWfdbAhaAnnotations,
  encodeWfdbAnnotations,
  openWfdb,
  openWfdbAnnotations,
  parseWfdbFlacInfo,
  parseWfdbHeader,
  readWfdbAhaAnnotations,
  readWfdbAnnotations,
  wfdbAnnotationLabels,
  wfdbDevice,
  wfdbFlacFormats,
  wfdbFrameTime,
  wfdbLimits,
  wfdbPhysical,
  wfdbSampleFormats
};
