import { binaryFile } from "../../files/binary.js";
import type { BinaryFileSource } from "../../files/binary.js";
import { WfdbError } from "./types.js";
import type {
  WfdbInput,
  WfdbLimits,
  WfdbRecording,
  WfdbHeader,
  WfdbSignal,
  WfdbRead,
  WfdbWaveformPart,
  WfdbBlock,
  WfdbChecksum,
  WfdbFlacStream,
  WfdbFlacInfo,
} from "./types.js";
import { parseWfdbHeader, wfdbLimits } from "./header.js";
import {
  decodeWfdbSamples,
  encodedBytes,
  packedRange,
  sentinel,
  wfdbSampleFormats,
} from "./samples.js";
import { parseWfdbFlacInfo, wfdbFlacFormats } from "./flac.js";
type Group = {
  fileName: string;
  format: number;
  source?: BinaryFileSource;
  signals: WfdbSignal[];
  spf: number;
  offset: number;
  flac?: { stream: WfdbFlacStream; info: WfdbFlacInfo };
  rolling?: { frame: number; values: number[] };
};
type Single = { header: WfdbHeader; frames: bigint; groups: Group[] };
const safe = (n: bigint) => {
  if (n < 0n || n > BigInt(Number.MAX_SAFE_INTEGER))
    throw new WfdbError("bounds");
  return Number(n);
};
const source = (v: Uint8Array | Blob | BinaryFileSource): BinaryFileSource => {
  try {
    const s =
      v instanceof Uint8Array ||
      (typeof Blob !== "undefined" && v instanceof Blob)
        ? binaryFile(v)
        : (v as BinaryFileSource);
    if (
      !s ||
      typeof s.read !== "function" ||
      !Number.isSafeInteger(s.size) ||
      s.size < 0
    )
      throw new WfdbError("input");
    return s;
  } catch {
    throw new WfdbError("input");
  }
};
/** Explicit range sources only. Multi-segment outputs stay partitioned, preserving each segment's native layout/calibration rather than silently remapping/resampling. */
export async function openWfdb(
  input: WfdbInput,
  options: WfdbLimits = {},
): Promise<WfdbRecording> {
  const l = wfdbLimits(options);
  let closed = false,
    busy = false,
    active: AbortController | undefined,
    headerTotal = 0;
  const codecs = new Set<WfdbFlacStream>();
  let closing: Promise<void> | undefined;
  const close = async () => {
      if (closing) return closing;
      closed = true;
      active?.abort();
      options.signal?.removeEventListener("abort", outerAbort);
      closing = Promise.allSettled(
        [...codecs].map((c) => Promise.resolve().then(() => c.close())),
      ).then(() => {});
      return closing;
    },
    outerAbort = () => void close();
  options.signal?.addEventListener("abort", outerAbort, { once: true });
  const check = (s: AbortSignal) => {
    if (s.aborted || options.signal?.aborted) throw new WfdbError("aborted");
    if (closed) throw new WfdbError("closed");
  };
  async function task<T>(
    f: (s: AbortSignal) => Promise<T>,
    external?: AbortSignal,
  ): Promise<T> {
    if (closed) throw new WfdbError("closed");
    if (busy) throw new WfdbError("busy");
    if (external?.aborted || options.signal?.aborted) {
      await close();
      throw new WfdbError("aborted");
    }
    busy = true;
    const c = new AbortController();
    active = c;
    let rejectStop: (e: WfdbError) => void = () => {};
    const stopped = new Promise<never>((_, reject) => (rejectStop = reject)),
      abort = () => {
        rejectStop(new WfdbError("aborted"));
        void close();
      },
      own = () =>
        rejectStop(
          new WfdbError(options.signal?.aborted ? "aborted" : "closed"),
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
      active = undefined;
      busy = false;
    }
  }
  async function range(
    src: BinaryFileSource,
    start: number,
    n: number,
    s: AbortSignal,
  ) {
    check(s);
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(n) ||
      start < 0 ||
      n < 0 ||
      start + n > src.size
    )
      throw new WfdbError("truncated");
    const b = await src.read(start, n, s);
    check(s);
    if (
      !(b instanceof Uint8Array) ||
      b.length !== n ||
      (typeof SharedArrayBuffer !== "undefined" &&
        b.buffer instanceof SharedArrayBuffer)
    )
      throw new WfdbError("io");
    return b;
  }
  async function header(i: WfdbInput, s: AbortSignal) {
    if (!i || typeof i !== "object") throw new WfdbError("input");
    const src = source(i.header);
    if (
      src.size > l.maxHeaderBytes ||
      (headerTotal += src.size) > Math.min(67108864, l.maxHeaderBytes * 16)
    )
      throw new WfdbError("bounds");
    return parseWfdbHeader(await range(src, 0, src.size, s), options);
  }
  function frames(i: WfdbInput, h: WfdbHeader) {
    const n = i.frames ?? h.frames;
    if (
      typeof n !== "bigint" ||
      n < 0n ||
      (h.frames !== null && n !== h.frames)
    )
      throw new WfdbError("input");
    safe(n);
    return n;
  }
  async function single(
    i: WfdbInput,
    h: WfdbHeader,
    s: AbortSignal,
    layout = false,
  ): Promise<Single> {
    if (h.segmentCount !== null) throw new WfdbError("unsupported");
    const n = layout ? 0n : frames(i, h),
      groups: Group[] = [],
      seen = new Set<string>();
    if (
      layout &&
      (h.frames !== null ||
        h.signals.some((v) => v.fileName !== "~" || v.format !== 0))
    )
      throw new WfdbError("format");
    for (const sig of h.signals) {
      if (
        !wfdbSampleFormats.includes(sig.format as never) &&
        !wfdbFlacFormats.includes(sig.format as never)
      )
        throw new WfdbError("unsupported");
      if ((sig.fileName === "~") !== (sig.format === 0))
        throw new WfdbError("format");
      let g = groups.at(-1);
      if (!g || g.fileName !== sig.fileName) {
        if (seen.has(sig.fileName) && sig.format !== 0)
          throw new WfdbError("ambiguous");
        seen.add(sig.fileName);
        const src =
          sig.format === 0
            ? undefined
            : Object.hasOwn(i.files ?? {}, sig.fileName)
              ? source(i.files![sig.fileName])
              : undefined;
        if (!src && sig.format !== 0) throw new WfdbError("missing");
        if (src && src.size > l.maxFileBytes) throw new WfdbError("bounds");
        g = {
          fileName: sig.fileName,
          format: sig.format,
          source: src,
          signals: [],
          spf: 0,
          offset: safe(sig.byteOffset),
        };
        groups.push(g);
      }
      if (
        g.format !== sig.format ||
        g.offset !== safe(sig.byteOffset) ||
        (g.signals.length && g.signals[0].blockSize !== sig.blockSize)
      )
        throw new WfdbError("format");
      g.signals.push(sig);
      g.spf += sig.samplesPerFrame;
    }
    for (const g of groups) {
      const total = safe(n) * g.spf;
      if (!Number.isSafeInteger(total)) throw new WfdbError("bounds");
      if (wfdbFlacFormats.includes(g.format as never)) {
        const codec = i.flac ?? input.flac;
        if (!codec || typeof codec.open !== "function")
          throw new WfdbError("unsupported");
        const spf = g.signals[0].samplesPerFrame;
        if (
          g.signals.length > 8 ||
          g.signals.some((v) => v.samplesPerFrame !== spf)
        )
          throw new WfdbError("format");
        const info = parseWfdbFlacInfo(await range(g.source!, 0, 42, s));
        if (
          info.channels !== g.signals.length ||
          info.bitsPerSample > g.format - 500
        )
          throw new WfdbError("format");
        const needed = n * BigInt(spf) + BigInt(g.offset);
        if (info.samples !== null && needed > info.samples)
          throw new WfdbError("truncated");
        const stream = await codec.open({
          fileName: g.fileName,
          source: g.source!,
          info,
          signal: s,
          maxReadBytes: l.maxReadBytes,
        });
        if (
          !stream ||
          typeof stream.read !== "function" ||
          typeof stream.close !== "function"
        )
          throw new WfdbError("input");
        if (closed || s.aborted) {
          await stream.close();
          check(s);
        }
        codecs.add(stream);
        g.flac = { stream, info };
        continue;
      }
      if (g.source && g.offset + encodedBytes(total, g.format) > g.source.size)
        throw new WfdbError("truncated");
    }
    return { header: h, frames: n, groups };
  }
  let root: WfdbHeader,
    records: Map<string, Single>,
    total: bigint,
    layout: "single" | "fixed" | "variable";
  try {
    await task(async (s) => {
      root = await header(input, s);
      records = new Map();
      if (root.segmentCount === null) {
        const r = await single(input, root, s);
        records.set(root.recordName, r);
        total = r.frames;
        layout = "single";
        return;
      }
      total = root.segments.reduce((n, v) => n + v.frames, 0n);
      safe(total);
      if (input.frames !== undefined && input.frames !== total)
        throw new WfdbError("format");
      layout = root.segments[0]?.layout ? "variable" : "fixed";
      for (const seg of root.segments) {
        check(s);
        if (seg.gap) {
          if (seg.layout) throw new WfdbError("format");
          continue;
        }
        if (records.has(seg.recordName)) {
          if (records.get(seg.recordName)!.frames !== seg.frames)
            throw new WfdbError("format");
          continue;
        }
        const child = Object.hasOwn(input.segments ?? {}, seg.recordName)
          ? input.segments![seg.recordName]
          : undefined;
        if (!child) throw new WfdbError("missing");
        const h = await header(child, s);
        if (
          h.recordName !== seg.recordName ||
          h.frameRateHz !== root.frameRateHz ||
          h.segmentCount !== null
        )
          throw new WfdbError("format");
        const r = await single(
          { ...child, frames: seg.frames },
          h,
          s,
          seg.layout,
        );
        if (r.frames !== seg.frames) throw new WfdbError("format");
        records.set(seg.recordName, r);
      }
      const reference =
        layout === "variable"
          ? records.get(root.segments[0].recordName)
          : [...records.values()][0];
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
              "samplesPerFrame",
            ] as const)
              if (r.header.signals[i][k] !== reference.header.signals[i][k])
                throw new WfdbError("format");
        }
    });
  } catch (e) {
    await close();
    throw e;
  }
  const manifest = Object.freeze({
    header: root!,
    frames: total!,
    layout: layout!,
    segments: Object.freeze(
      root!.segments.map((segment) =>
        Object.freeze({
          segment,
          header: records!.get(segment.recordName)?.header,
        }),
      ),
    ),
    maxReadBytes: l.maxReadBytes,
  });
  async function groupRead(
    g: Group,
    start: number,
    count: number,
    s: AbortSignal,
  ) {
    const channels = g.signals.map((signal) => ({
      signal,
      digital: new Int32Array(count * signal.samplesPerFrame),
      valid: new Uint8Array(count * signal.samplesPerFrame),
      sampleRateHz: manifest.header.frameRateHz * signal.samplesPerFrame,
      startSample: BigInt(start) * BigInt(signal.samplesPerFrame),
      alignment: "stored" as const,
    }));
    if (g.format === 0) return { channels, raw: undefined };
    if (g.flac) {
      const spf = g.signals[0].samplesPerFrame,
        first = BigInt(start) * BigInt(spf) + BigInt(g.offset),
        samples = count * spf;
      const data = await g.flac.stream.read(first, samples, s);
      check(s);
      if (
        !(data instanceof Int32Array) ||
        data.length !== count * g.spf ||
        (typeof SharedArrayBuffer !== "undefined" &&
          data.buffer instanceof SharedArrayBuffer)
      )
        throw new WfdbError("io");
      const bound = 2 ** (g.flac.info.bitsPerSample - 1),
        bad = sentinel(g.format);
      for (let j = 0; j < channels.length; j++)
        for (let t = 0; t < samples; t++) {
          const v = data[t * channels.length + j];
          if (v < -bound || v >= bound) throw new WfdbError("format");
          channels[j].digital[t] = v;
          channels[j].valid[t] = v === bad ? 0 : 1;
        }
      return {
        channels,
        raw: undefined,
        compressed: Object.freeze({
          fileName: g.fileName,
          format: g.format as 508 | 516 | 524,
          info: g.flac.info,
          startSample: first,
          sampleCount: samples,
          integrity: "decoder-validated-range" as const,
        }),
      };
    }
    const r = packedRange(start * g.spf, count * g.spf, g.format),
      raw = await range(g.source!, g.offset + r.offset, r.bytes, s),
      decoded = decodeWfdbSamples(raw, g.format, count * g.spf, r.skip);
    let accum = g.signals.map((v) => v.initialValue);
    if (g.format === 8) {
      const cached =
        g.rolling && g.rolling.frame <= start ? g.rolling : undefined;
      let from = cached?.frame ?? 0;
      accum = cached ? cached.values.slice() : accum;
      const replay = (start - from) * g.spf;
      if (replay > l.maxReplayBytes) throw new WfdbError("seek");
      const batch = Math.max(1, Math.floor(65536 / g.spf));
      while (from < start) {
        check(s);
        const n = Math.min(batch, start - from),
          b = await range(g.source!, g.offset + from * g.spf, n * g.spf, s);
        let p = 0;
        for (let f = 0; f < n; f++)
          for (let j = 0; j < g.signals.length; j++)
            for (let k = 0; k < g.signals[j].samplesPerFrame; k++) {
              accum[j] += (b[p++] << 24) >> 24;
              if (accum[j] < -2147483648 || accum[j] > 2147483647)
                throw new WfdbError("bounds");
            }
        from += n;
      }
    }
    let p = 0;
    for (let f = 0; f < count; f++)
      for (let j = 0; j < channels.length; j++) {
        const c = channels[j],
          bad = sentinel(g.format);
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
        bytes: raw,
      }),
    };
  }
  function budget(r: Single, start: number, count: number) {
    let bytes = 0;
    for (const g of r.groups) {
      const n = count * g.spf;
      if (!Number.isSafeInteger(n) || n > 16777216)
        throw new WfdbError("bounds");
      bytes += n * 9; // counts+mask plus temporary decoded scalar array
      if (g.format !== 0 && !g.flac)
        bytes += packedRange(start * g.spf, n, g.format).bytes;
    }
    return bytes;
  }
  async function read(request: WfdbRead, s: AbortSignal): Promise<WfdbBlock> {
    const start = request?.startFrame ?? 0n,
      count = request?.frameCount;
    if (
      typeof start !== "bigint" ||
      start < 0n ||
      !Number.isSafeInteger(count) ||
      count < 0 ||
      start + BigInt(count) > manifest.frames
    )
      throw new WfdbError("bounds");
    if (count === 0)
      return Object.freeze({
        startFrame: start,
        frameCount: 0,
        parts: Object.freeze([]),
      });
    const selections: {
      r?: Single;
      index: number | null;
      global: bigint;
      local: bigint;
      n: number;
    }[] = [];
    if (manifest.layout === "single") {
      selections.push({
        r: records!.get(root!.recordName),
        index: null,
        global: start,
        local: start,
        n: count,
      });
    } else {
      let at = 0n;
      for (const seg of root!.segments) {
        const end = at + seg.frames,
          lo = start > at ? start : at,
          hi = start + BigInt(count) < end ? start + BigInt(count) : end;
        if (hi > lo)
          selections.push({
            r: seg.gap ? undefined : records!.get(seg.recordName),
            index: seg.index,
            global: lo,
            local: lo - at,
            n: Number(hi - lo),
          });
        at = end;
      }
    }
    let cost = 0;
    for (const v of selections)
      if (v.r) cost += budget(v.r, safe(v.local), v.n);
    if (cost > l.maxReadBytes) throw new WfdbError("bounds");
    const parts: WfdbBlock["parts"][number][] = [];
    for (const v of selections) {
      check(s);
      if (!v.r) {
        parts.push(
          Object.freeze({
            kind: "gap",
            segmentIndex: v.index!,
            startFrame: v.global,
            frameCount: v.n,
            missing: true,
          }),
        );
        continue;
      }
      const channels: WfdbWaveformPart["channels"][number][] = [],
        raw: WfdbWaveformPart["raw"][number][] = [],
        compressed: NonNullable<WfdbWaveformPart["compressed"]>[number][] = [];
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
          ...(compressed.length
            ? { compressed: Object.freeze(compressed) }
            : {}),
        }),
      );
    }
    return Object.freeze({
      startFrame: start,
      frameCount: count,
      parts: Object.freeze(parts),
    });
  }
  return Object.freeze({
    manifest,
    get closed() {
      return closed;
    },
    close,
    readSignals(request: WfdbRead) {
      return task((s) => read(request, s), request?.signal);
    },
    verifyChecksums(external?: AbortSignal) {
      return task(async (s) => {
        const out: WfdbChecksum[] = [];
        for (const r of records!.values()) {
          if (r.frames === 0n) continue;
          const sums = new Int32Array(r.header.signalCount);
          let at = 0n;
          const per = r.groups.reduce((n, g) => n + g.spf * 16, 0),
            batch = Math.min(
              16384,
              Math.floor(l.maxReadBytes / Math.max(1, per)),
            );
          if (batch < 1) throw new WfdbError("bounds");
          while (at < r.frames) {
            const n = Number(
              r.frames - at < BigInt(batch) ? r.frames - at : BigInt(batch),
            );
            for (const g of r.groups) {
              const { channels } = await groupRead(g, safe(at), n, s);
              for (const c of channels)
                for (const v of c.digital)
                  sums[c.signal.index] =
                    ((sums[c.signal.index] + v) << 16) >> 16;
            }
            at += BigInt(n);
          }
          for (const sig of r.header.signals) {
            const expected = sig.checksum,
              actual = sums[sig.index];
            out.push(
              Object.freeze({
                recordName: r.header.recordName,
                signalIndex: sig.index,
                expected,
                actual,
                status:
                  sig.format === 0
                    ? "not-applicable"
                    : r.header.frames === null
                      ? "length-unspecified"
                      : expected === null
                        ? "absent"
                        : expected === actual
                          ? "match"
                          : "mismatch",
              }),
            );
          }
        }
        return Object.freeze(out);
      }, external);
    },
  });
}
