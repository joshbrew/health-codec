import {
  binaryFile,
  HealthImportError as E,
  type BinaryFileSource,
} from "../../files/binary.js";
import { createOwnedFileSession } from "../../files/owned-input.js";
import { fields, uint } from "./codec.js";
import { parseOptions, parseNativeYaml, textBytes } from "./yaml.js";
import {
  parseClariusMetadata,
  parseClariusImu,
  parseClariusTgcRecord,
} from "./sidecar.js";
import type {
  ClariusSidecarOptions,
  ClariusSidecarKind,
  ClariusSidecarInput,
  ClariusSidecarDeviceOptions,
  ClariusSidecarRecording,
  ClariusSidecarReading,
  ClariusSidecarMap,
  ClariusTgcHeader,
  ClariusSidecarSource,
} from "./sidecar-types.js";
const parserKeys = [
  "maxDocumentBytes",
  "maxValues",
  "maxDepth",
  "maxLineBytes",
  "magnetometerUnit",
];
export const sidecarKeys = [
  ...parserKeys,
  "maxFileBytes",
  "chunkBytes",
  "maxRecords",
  "timeoutMs",
  "closeTimeoutMs",
  "signal",
  "onRecord",
];
export function sidecarOptions<K extends ClariusSidecarKind>(
  kind: K,
  input: ClariusSidecarOptions<K>,
) {
  if (!["metadata", "imu", "tgc"].includes(kind)) throw new E("input");
  const o = fields(input, sidecarKeys),
    p = parseOptions(
      Object.fromEntries(
        Object.entries(o).filter(([k]) => parserKeys.includes(k)),
      ),
    );
  if (
    (o.signal !== undefined && !(o.signal instanceof AbortSignal)) ||
    (o.onRecord !== undefined && typeof o.onRecord !== "function")
  )
    throw new E("input");
  return Object.freeze({
    ...p,
    maxFileBytes: uint(
      o.maxFileBytes === undefined ? 64 * 1024 ** 2 : o.maxFileBytes,
      0,
      1024 ** 3,
    ),
    chunkBytes: uint(
      o.chunkBytes === undefined ? 65536 : o.chunkBytes,
      1,
      1048576,
    ),
    maxRecords: uint(
      o.maxRecords === undefined ? 1000000 : o.maxRecords,
      0,
      10000000,
    ),
    timeoutMs: uint(o.timeoutMs === undefined ? 15000 : o.timeoutMs, 1, 300000),
    closeTimeoutMs: uint(
      o.closeTimeoutMs === undefined ? 2000 : o.closeTimeoutMs,
      1,
      30000,
    ),
    signal: o.signal as AbortSignal | undefined,
    onRecord: o.onRecord as ClariusSidecarOptions<K>["onRecord"],
  });
}
interface State {
  source: BinaryFileSource;
  size: number;
  position: number;
  chunk: Uint8Array;
  at: number;
  header?: Readonly<{ native: ClariusTgcHeader; raw: string }>;
  headerDone: boolean;
  eof: boolean;
}
/** Shared owned file lifecycle;one range chunk plus one bounded physical line/document,no record history. */
export async function connectClariusSidecar<
  Input,
  K extends ClariusSidecarKind,
  P extends ClariusSidecarInput,
>(
  kind: K,
  input: Input,
  configuration: ClariusSidecarDeviceOptions<Input, K, P>,
  signal: AbortSignal,
): Promise<ClariusSidecarRecording<K, P>> {
  const c = fields(configuration, [
      ...sidecarKeys.filter((k) => k !== "signal"),
      "open",
    ]),
    { open, ...values } = c;
  if (typeof open !== "function") throw new E("input");
  const o = sidecarOptions(kind, { ...values, signal });
  const parser = Object.fromEntries(
    parserKeys.map((k) => [k, o[k as keyof typeof o]]),
  );
  let recordsRead = 0,
    bytesRead = 0;
  const owner = createOwnedFileSession<Input, State, P>(
    input,
    {
      open: open as ClariusSidecarDeviceOptions<Input, K, P>["open"],
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      initialize: async (selected) => {
        const size =
          typeof selected === "string"
            ? textBytes(selected)
            : selected instanceof Uint8Array
              ? selected.byteLength
              : selected?.size;
        if (!Number.isSafeInteger(size) || size < 0 || size > o.maxFileBytes)
          throw new E("capacity");
        const source =
          typeof selected === "string"
            ? binaryFile(new Blob([selected]))
            : selected instanceof Uint8Array ||
                (typeof Blob !== "undefined" && selected instanceof Blob)
              ? binaryFile(selected as Uint8Array | Blob)
              : (selected as BinaryFileSource);
        if (!source || typeof source.read !== "function") throw new E("input");
        return {
          source,
          size,
          position: 0,
          chunk: new Uint8Array(),
          at: 0,
          headerDone: false,
          eof: false,
        };
      },
    },
    signal,
  );
  let closeResult: { readonly forced: boolean } | undefined,
    closing: Promise<{ readonly forced: boolean }> | undefined;
  const close = () =>
    (closing ??= owner.close().then((r) => (closeResult = r)));
  try {
    await owner.ready;
  } catch (e) {
    const r = await close();
    if (
      e instanceof Error &&
      Object.isExtensible(e) &&
      !Object.hasOwn(e, "closeResult")
    )
      Object.defineProperty(e, "closeResult", { value: r });
    throw e;
  }
  async function fill(s: State, life: AbortSignal): Promise<boolean> {
    if (s.at < s.chunk.length) return true;
    if (s.position === s.size) return false;
    if (life.aborted) throw new E("aborted");
    const n = Math.min(o.chunkBytes, s.size - s.position),
      bytes = await s.source.read(s.position, n, life);
    if (life.aborted) throw new E("aborted");
    if (
      !(bytes instanceof Uint8Array) ||
      !(bytes.buffer instanceof ArrayBuffer) ||
      bytes.length !== n
    )
      throw new E("truncated", s.position);
    s.chunk = Uint8Array.from(bytes);
    s.at = 0;
    s.position += n;
    bytesRead += n;
    return true;
  }
  async function line(
    s: State,
    life: AbortSignal,
  ): Promise<string | undefined> {
    const parts: Uint8Array[] = [];
    let size = 0;
    const add = (p: Uint8Array) => {
      size += p.length;
      if (size > o.maxLineBytes + 2) throw new E("capacity");
      if (p.length) parts.push(p);
    };
    while (await fill(s, life)) {
      const cr = s.chunk.indexOf(13, s.at),
        lf = s.chunk.indexOf(10, s.at),
        end = cr < 0 ? lf : lf < 0 ? cr : Math.min(cr, lf);
      if (end < 0) {
        add(s.chunk.subarray(s.at));
        s.at = s.chunk.length;
        continue;
      }
      const isCr = s.chunk[end] === 13;
      add(s.chunk.subarray(s.at, end + 1));
      s.at = end + 1;
      if (isCr && (await fill(s, life)) && s.chunk[s.at] === 10) {
        add(s.chunk.subarray(s.at, s.at + 1));
        s.at++;
      }
      break;
    }
    if (!size) return;
    const bytes = new Uint8Array(size);
    let at = 0;
    for (const p of parts) {
      bytes.set(p, at);
      at += p.length;
    }
    let raw;
    try {
      raw = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        bytes,
      );
    } catch {
      throw new E("format");
    }
    if (textBytes(raw.replace(/(?:\r\n|\r|\n)$/, "")) > o.maxLineBytes)
      throw new E("capacity");
    return raw;
  }
  const body = (raw: string) =>
    raw
      .replace(/(?:\r\n|\r|\n)$/, "")
      .replace(/^\uFEFF/, "")
      .trim();
  const content = (raw: string) => {
    const v = body(raw);
    return !!v && !v.startsWith("#") && v !== "---" && v !== "...";
  };
  async function next(
    s: State,
    life: AbortSignal,
  ): Promise<ClariusSidecarReading<K>> {
    if (s.eof) return { record: null, done: true };
    let parts: string[] = [],
      count = 0,
      hasContent = false;
    const add = (raw: string) => {
      count += textBytes(raw);
      if (count > o.maxDocumentBytes) throw new E("capacity");
      parts.push(raw);
    };
    if (kind === "tgc") {
      for (;;) {
        const raw = await line(s, life);
        if (raw === undefined) {
          s.eof = true;
          if (!s.headerDone) {
            s.header = Object.freeze({
              native: parseNativeYaml(parts.join(""), o) as ClariusTgcHeader,
              raw: parts.join(""),
            });
            parts = [];
            s.headerDone = true;
          }
          const declared = s.header?.native.frames;
          if (declared !== undefined && declared !== recordsRead)
            throw new E("format");
          return { record: null, done: true, tail: parts.join("") };
        }
        const text = body(raw);
        if (/^timestamp\s*:/.test(text)) {
          if (!s.headerDone) {
            const text = parts.join(""),
              native = parseNativeYaml(text, o);
            if (
              native.frames !== undefined &&
              (typeof native.frames !== "number" ||
                !Number.isSafeInteger(native.frames) ||
                native.frames < 0)
            )
              throw new E("format");
            s.header = Object.freeze({
              native: native as ClariusTgcHeader,
              raw: text,
            });
            s.headerDone = true;
            parts = [];
            count = 0;
          }
          add(raw);
          const record = parseClariusTgcRecord(parts.join(""), parser);
          if (
            s.header?.native.frames !== undefined &&
            recordsRead >= s.header.native.frames
          )
            throw new E("format");
          return { record: record as ClariusSidecarMap[K], done: false };
        }
        if (s.headerDone && content(raw)) throw new E("format");
        add(raw);
      }
    }
    for (;;) {
      const raw = await line(s, life);
      if (raw === undefined) {
        s.eof = true;
        break;
      }
      add(raw);
      const text = body(raw);
      if (kind === "imu" && (text === "---" || text === "...") && hasContent)
        break;
      if (content(raw)) hasContent = true;
    }
    const text = parts.join("");
    if (kind === "imu" && !hasContent)
      return { record: null, done: s.eof, tail: text };
    const record =
      kind === "metadata"
        ? parseClariusMetadata(text, parser)
        : parseClariusImu(text, parser);
    return { record: record as ClariusSidecarMap[K], done: s.eof };
  }
  return Object.freeze({
    kind,
    get closed() {
      return owner.closed;
    },
    api: Object.freeze({
      source: () => owner.state().source as ClariusSidecarSource<P>,
      header: () => (owner.closed ? undefined : owner.state().header),
      get lastCloseResult() {
        return closeResult;
      },
    }),
    close,
    stats: () => ({
      recordsRead,
      bytesRead,
      cachedRecords: 0 as const,
      closed: owner.closed,
    }),
    async read() {
      try {
        return await owner.run(async (s, life) => {
          const r = await next(s, life);
          if (r.record) {
            if (recordsRead >= o.maxRecords) throw new E("capacity");
            recordsRead++;
            await o.onRecord?.(r.record);
          }
          return r;
        });
      } catch (e) {
        if (owner.closed) await close();
        throw e;
      }
    },
  });
}
/** Lazy native sidecar reader. Direct custom sources remain host-owned;common openers may return an owned close callback. */
export function openClariusSidecar<
  K extends ClariusSidecarKind,
  P extends ClariusSidecarInput,
>(
  kind: K,
  input: P,
  options: ClariusSidecarOptions<K> = {},
): Promise<ClariusSidecarRecording<K, P>> {
  const o = sidecarOptions(kind, options),
    { signal, ...parser } = o;
  let selected: P | undefined = input;
  return connectClariusSidecar(
    kind,
    undefined,
    {
      ...parser,
      open: () => {
        const input = selected!;
        selected = undefined;
        return { input };
      },
    },
    signal ?? new AbortController().signal,
  );
}
