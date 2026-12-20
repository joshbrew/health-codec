import { binaryFile } from "../../files/binary.js";
import type { BinaryFileSource } from "../../files/binary.js";
import { WfdbError } from "./types.js";
import type {
  WfdbAnnotation,
  WfdbAnnotationEnd,
  WfdbAnnotationOptions,
} from "./types.js";
import { limit } from "./header.js";
/** Standard source label names only; a recording may declare custom labels. This table is not a diagnostic classifier. Codes outside this table remain native integers. */
export const wfdbAnnotationLabels = Object.freeze(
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
      [41, "r", "RONT"],
    ].map(([code, symbol, name]) => [
      code,
      Object.freeze({
        code: code as number,
        symbol: symbol as string,
        name: name as string,
      }),
    ]),
  ) as Readonly<
    Record<
      number,
      { readonly code: number; readonly symbol: string; readonly name: string }
    >
  >,
);
/** Demand-driven binary annotation events. Pseudo-fields, exact signed SKIP timing and AUX bytes are retained. No AHA auto-detection, label rewriting, link fetch or sample-rate conversion. */
export async function* readWfdbAnnotations(
  input: Uint8Array | Blob | BinaryFileSource,
  options: WfdbAnnotationOptions = {},
): AsyncGenerator<WfdbAnnotation | WfdbAnnotationEnd> {
  if (!options || typeof options !== "object" || Array.isArray(options))
    throw new WfdbError("input");
  const maxFile = limit(options.maxFileBytes, 34359738368, 1099511627776),
    maxCount = limit(options.maxAnnotations, 10000000, 100000000),
    maxRecord = limit(options.maxAnnotationBytes, 65536, 1048576);
  let src: BinaryFileSource;
  try {
    src =
      input instanceof Uint8Array ||
      (typeof Blob !== "undefined" && input instanceof Blob)
        ? binaryFile(input)
        : (input as BinaryFileSource);
  } catch {
    throw new WfdbError("input");
  }
  if (
    !src ||
    typeof src.read !== "function" ||
    !Number.isSafeInteger(src.size) ||
    src.size < 0
  )
    throw new WfdbError("input");
  if (src.size > maxFile) throw new WfdbError("bounds");
  let buffer: Uint8Array = new Uint8Array();
  let pos = 0,
    begin = 0,
    at = 0,
    sample = 0n,
    num = 0,
    channel = 0,
    count = 0,
    declared: number | undefined;
  const check = () => {
    if (options.signal?.aborted) throw new WfdbError("aborted");
  };
  async function bytes(n: number) {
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
            options.signal,
          );
        } catch (e) {
          throw e instanceof WfdbError ? e : new WfdbError("io");
        }
        check();
        if (
          !(buffer instanceof Uint8Array) ||
          buffer.length !== Math.min(32768, src.size - pos) ||
          (typeof SharedArrayBuffer !== "undefined" &&
            buffer.buffer instanceof SharedArrayBuffer)
        )
          throw new WfdbError("io");
      }
      const k = Math.min(n - done, buffer.length - (pos - begin));
      out.set(buffer.subarray(pos - begin, pos - begin + k), done);
      done += k;
      pos += k;
    }
    return out;
  }
  let next: Uint8Array | undefined;
  while (true) {
    check();
    const start = pos - (next ? 2 : 0),
      chunks: Uint8Array[] = [],
      push = (b: Uint8Array) => {
        at += b.length;
        if (at > maxRecord) throw new WfdbError("bounds");
        chunks.push(b);
      };
    at = 0;
    let word = next ?? (await bytes(2));
    next = undefined;
    push(word);
    // Initial SKIPs can precede the first actual annotation; later SKIPs are consumed with the preceding annotation below.
    const modifiers: WfdbAnnotation["modifiers"][number][] = [];
    while (word[1] >> 2 === 59) {
      if ((word[0] | ((word[1] & 3) << 8)) !== 0) throw new WfdbError("format");
      const b = await bytes(4);
      push(b);
      const delta = BigInt(((b[0] | (b[1] << 8)) << 16) | (b[2] | (b[3] << 8)));
      sample += delta;
      modifiers.push({ kind: "skip", delta });
      word = await bytes(2);
      push(word);
    }
    const code = word[1] >> 2,
      dt = word[0] | ((word[1] & 3) << 8);
    if (code === 0 && dt === 0) {
      if (chunks.length !== 1) throw new WfdbError("format");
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
        trailingPaddingBytes: trailing,
      });
      return;
    }
    if (code >= 59) throw new WfdbError("format");
    sample += BigInt(dt);
    const current = sample,
      auxiliary: WfdbAnnotation["auxiliary"][number][] = [];
    let subtype = 0;
    while (true) {
      const b = await bytes(2),
        c = b[1] >> 2,
        value = b[0] | ((b[1] & 3) << 8);
      if (c < 59) {
        next = b;
        break;
      }
      push(b);
      if (c === 59) {
        if (value !== 0) throw new WfdbError("format");
        const b = await bytes(4);
        push(b);
        const delta = BigInt(
          ((b[0] | (b[1] << 8)) << 16) | (b[2] | (b[3] << 8)),
        );
        sample += delta;
        modifiers.push({ kind: "skip", delta });
      } else if (c === 60 || c === 61 || c === 62) {
        const val = c === 62 ? b[0] : (b[0] << 24) >> 24;
        if (c === 60) num = val;
        else if (c === 61) subtype = val;
        else channel = val;
        modifiers.push({
          kind: c === 60 ? "num" : c === 61 ? "subtype" : "channel",
          value: val,
        });
      } else {
        const n = b[0],
          p = await bytes(n + (n % 2));
        push(p);
        const raw = p.slice(0, n),
          latin1 = Array.from(raw, (v) => String.fromCharCode(v)).join("");
        auxiliary.push(
          Object.freeze({
            bytes: raw,
            latin1,
            padding: n % 2 ? p[n] : undefined,
          }),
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
    for (const c of chunks) {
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
      offset: start,
    });
  }
}
