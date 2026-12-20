import {
  binaryFile,
  HealthImportError as E,
  type BinaryFileSource,
} from "../../files/binary.js";
import { createOwnedFileSession } from "../../files/owned-input.js";
import { fields, integer } from "./channel-codec.js";
import { telemedRange as range } from "./file-input.js";
import {
  rfOptions,
  rfOptionKeys,
  rfFormat,
  rfLayout,
  rfHeader,
  rfFrame,
} from "./rf-codec.js";
import type {
  TelemedChannelInput,
  TelemedChannelSource,
} from "./channel-types.js";
import type {
  TelemedRfFormat,
  TelemedRfOptions,
  TelemedRfDeviceOptions,
  TelemedRfRecording,
  TelemedRfFileHeader,
} from "./rf-types.js";
interface State {
  source: BinaryFileSource;
  size: number;
  format: TelemedRfFormat;
  start: 0 | 6;
  header: TelemedRfFileHeader;
}
/** Native variable-record reader;one shared owned-file owner,one initial header,no frame/index cache. */
export async function connectTelemedRf<Input, P extends TelemedChannelInput>(
  input: Input,
  configuration: TelemedRfDeviceOptions<Input, P>,
  signal: AbortSignal,
): Promise<TelemedRfRecording<P>> {
  const c = fields(configuration, [
    "open",
    ...rfOptionKeys.filter((k) => k !== "signal"),
  ]);
  if (typeof c.open !== "function") throw new E("input");
  const { open, ...limits } = c,
    o = rfOptions(limits);
  let next = 0,
    nextOffset = 0,
    headersRead = 0,
    framesRead = 0,
    payloadBytesRead = 0;
  const layoutAt = async (
    s: { source: BinaryFileSource; size: number; format: TelemedRfFormat },
    offset: number,
    life: AbortSignal,
  ) => {
    const fixed = s.format === "untagged-rf" ? 28 : 44;
    const prefix = Uint8Array.from(
        await range(s.source, s.size, offset, fixed, life),
      ),
      layout = rfLayout(prefix, s.format, o);
    headersRead++;
    if (offset + layout.recordBytes > s.size) throw new E("truncated", offset);
    return { prefix, layout };
  };
  const owner = createOwnedFileSession<Input, State, P>(
    input,
    {
      open: open as TelemedRfDeviceOptions<Input, P>["open"],
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      initialize: async (selected, life) => {
        const size =
          selected instanceof Uint8Array ? selected.byteLength : selected?.size;
        if (!Number.isSafeInteger(size) || size < 0) throw new E("input");
        if (size > o.maxFileBytes) throw new E("capacity");
        const source =
          selected instanceof Uint8Array ||
          (typeof Blob !== "undefined" && selected instanceof Blob)
            ? binaryFile(selected as Uint8Array | Blob)
            : (selected as BinaryFileSource);
        if (!source || typeof source.read !== "function") throw new E("input");
        const start = o.format === "untagged-rf" ? 0 : 6;
        const magic = Uint8Array.from(
            await range(source, size, 0, start, life),
          ),
          format = rfFormat(magic, o.format),
          state = { source, size, format };
        let firstFrame = null;
        if (size > start) {
          if (o.maxFrames === 0) throw new E("capacity");
          const { prefix, layout } = await layoutAt(state, start, life),
            raw = new Uint8Array(layout.headerBytes);
          raw.set(prefix);
          raw.set(
            await range(
              source,
              size,
              start + layout.fixed,
              layout.headerBytes - layout.fixed,
              life,
            ),
            layout.fixed,
          );
          firstFrame = rfHeader(raw, layout, o.rowTimestampUnit);
        }
        nextOffset = start;
        return {
          ...state,
          start,
          header: Object.freeze({
            format,
            fileBytes: size,
            prefixBytes: start,
            rawPrefix: magic,
            firstFrame,
          }),
        };
      },
    },
    signal,
  );
  let closing: Promise<{ readonly forced: boolean }> | undefined,
    lastCloseResult: { readonly forced: boolean } | undefined;
  const close = () =>
    (closing ??= owner.close().then((r) => (lastCloseResult = r)));
  try {
    await owner.ready;
  } catch (error) {
    const receipt = await close();
    if (
      error instanceof Error &&
      Object.isExtensible(error) &&
      !Object.hasOwn(error, "closeResult")
    )
      Object.defineProperty(error, "closeResult", { value: receipt });
    throw error;
  }
  const header = owner.state().header;
  const run = async <T>(
    work: (s: State, signal: AbortSignal) => Promise<T>,
  ) => {
    try {
      return await owner.run(work);
    } catch (error) {
      if (owner.closed) await close();
      throw error;
    }
  };
  const frame = async (
    s: State,
    index: number,
    offset: number,
    life: AbortSignal,
    prepared?: Awaited<ReturnType<typeof layoutAt>>,
  ) => {
    const { prefix, layout } = prepared ?? (await layoutAt(s, offset, life)),
      raw = new Uint8Array(layout.recordBytes);
    raw.set(prefix);
    raw.set(
      await range(
        s.source,
        s.size,
        offset + layout.fixed,
        layout.recordBytes - layout.fixed,
        life,
      ),
      layout.fixed,
    );
    const value = rfFrame(raw, layout, index, offset, o.rowTimestampUnit);
    framesRead++;
    payloadBytesRead += layout.payloadBytes;
    return value;
  };
  const locate = async (s: State, index: number, life: AbortSignal) => {
    let at = s.start as number,
      seen = 0;
    while (seen < index && at < s.size) {
      if (seen >= o.maxFrames) throw new E("capacity");
      const { layout } = await layoutAt(s, at, life);
      at += layout.recordBytes;
      seen++;
    }
    return { offset: at, index: seen };
  };
  return Object.freeze({
    header,
    get closed() {
      return owner.closed;
    },
    api: Object.freeze({
      source: () => owner.state().source as TelemedChannelSource<P>,
      prefixBytes: () => new Uint8Array(header.rawPrefix),
      get lastCloseResult() {
        return lastCloseResult;
      },
    }),
    close,
    read: () =>
      run(async (s, life) => {
        if (nextOffset === s.size) return { header, frame: null, done: true };
        if (next >= o.maxFrames) throw new E("capacity");
        const f = await frame(s, next, nextOffset, life);
        nextOffset += f.raw.length;
        next++;
        return { header, frame: f, done: nextOffset === s.size };
      }),
    async readFrame(index: number) {
      integer(index, 0, o.maxFrames - 1);
      const value = await run(async (s, life) => {
        const found = await locate(s, index, life);
        return found.index === index && found.offset < s.size
          ? frame(s, index, found.offset, life)
          : null;
      });
      if (value === null) throw new E("input");
      return value;
    },
    async seek(index: number) {
      integer(index, 0, o.maxFrames);
      const ok = await run(async (s, life) => {
        const found = await locate(s, index, life);
        if (found.index !== index) return false;
        next = index;
        nextOffset = found.offset;
        return true;
      });
      if (!ok) throw new E("input");
    },
    stats: () =>
      Object.freeze({
        nextFrame: next,
        nextOffset,
        framesRead,
        headersRead,
        payloadBytesRead,
        cachedFrames: 0 as const,
        cachedIndexEntries: 0 as const,
        closed: owner.closed,
      }),
  });
}
/** Select tagged native RF files by magic;untagged RF must be requested explicitly. No scanner/path/format fallback. */
export function openTelemedRf<P extends TelemedChannelInput>(
  input: P,
  options: TelemedRfOptions = {},
): Promise<TelemedRfRecording<P>> {
  const { signal, ...limits } = rfOptions(options);
  let selected: P | undefined = input;
  return connectTelemedRf(
    undefined,
    {
      ...limits,
      open: () => {
        const input = selected!;
        selected = undefined;
        return { input };
      },
    },
    signal ?? new AbortController().signal,
  );
}
