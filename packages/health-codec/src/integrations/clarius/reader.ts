import {
  binaryFile,
  HealthImportError as E,
  type BinaryFileSource,
} from "../../files/binary.js";
import { createOwnedFileSession } from "../../files/owned-input.js";
import {
  fields,
  rawOptions,
  uint,
  layout,
  decodeClariusRawHeader,
  rawFrame,
} from "./codec.js";
import type {
  ClariusRawKind,
  ClariusRawInput,
  ClariusRawOptions,
  ClariusRawDeviceOptions,
  ClariusRawRecording,
  ClariusRawReading,
  ClariusRawSource,
} from "./types.js";
interface State {
  source: BinaryFileSource;
  size: number;
  header: ReturnType<typeof decodeClariusRawHeader>;
  headerBytes: Uint8Array;
  layout: ReturnType<typeof layout>;
}
async function range(
  s: BinaryFileSource,
  size: number,
  offset: number,
  length: number,
  signal: AbortSignal,
): Promise<Uint8Array> {
  if (signal.aborted) throw new E("aborted");
  if (offset + length > size) throw new E("truncated", offset);
  const bytes = await s.read(offset, length, signal);
  if (signal.aborted) throw new E("aborted");
  if (
    !(bytes instanceof Uint8Array) ||
    !(bytes.buffer instanceof ArrayBuffer) ||
    bytes.length !== length
  )
    throw new E("truncated", offset);
  return bytes;
}
/** Internal selected owned-file workflow. The common adapter and direct reader share the same parser/owner. */
export async function connectClariusRaw<
  Input,
  K extends ClariusRawKind,
  P extends ClariusRawInput,
>(
  input: Input,
  configuration: ClariusRawDeviceOptions<Input, K, P>,
  signal: AbortSignal,
): Promise<ClariusRawRecording<K, P>> {
  const c = fields(configuration, [
    "open",
    "kind",
    "maxFileBytes",
    "maxFrameBytes",
    "maxFrames",
    "timeoutMs",
    "closeTimeoutMs",
  ]);
  if (typeof c.open !== "function") throw new E("input");
  const { open, ...parser } = c,
    o = rawOptions({ ...parser, signal } as ClariusRawOptions<K>);
  let next = 0,
    framesRead = 0,
    payloadBytesRead = 0;
  const owner = createOwnedFileSession<Input, State, P>(
    input,
    {
      open: open as ClariusRawDeviceOptions<Input, K, P>["open"],
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      initialize: async (selected, life) => {
        const size =
          selected instanceof Uint8Array ? selected.byteLength : selected?.size;
        if (!Number.isSafeInteger(size) || size < 20) throw new E("truncated");
        if (size > o.maxFileBytes) throw new E("capacity");
        const source =
          selected instanceof Uint8Array ||
          (typeof Blob !== "undefined" && selected instanceof Blob)
            ? binaryFile(selected as Uint8Array | Blob)
            : (selected as BinaryFileSource);
        if (!source || typeof source.read !== "function") throw new E("input");
        const headerBytes = Uint8Array.from(
            await range(source, size, 0, 20, life),
          ),
          header = decodeClariusRawHeader(headerBytes),
          l = layout(header, o);
        if (l.totalBytes !== size)
          throw new E(l.totalBytes > size ? "truncated" : "format");
        return { source, size, headerBytes, header, layout: l };
      },
    },
    signal,
  );
  let lastCloseResult: { readonly forced: boolean } | undefined,
    closing: Promise<{ readonly forced: boolean }> | undefined;
  const close = () =>
    (closing ??= owner.close().then((r) => (lastCloseResult = r)));
  try {
    await owner.ready;
  } catch (e) {
    const closeResult = await close();
    if (
      e instanceof Error &&
      Object.isExtensible(e) &&
      !Object.hasOwn(e, "closeResult")
    )
      Object.defineProperty(e, "closeResult", { value: closeResult });
    throw e;
  }
  const header = owner.state().header;
  const frame = async (s: State, index: number, life: AbortSignal) => {
    uint(index, 0, s.header.numFrames - 1);
    const offset = 20 + index * s.layout.frameBytes;
    const bytes = await range(
        s.source,
        s.size,
        offset,
        s.layout.frameBytes,
        life,
      ),
      result = rawFrame(s.header, s.headerBytes, bytes, index, offset, o.kind);
    framesRead++;
    payloadBytesRead += s.layout.payloadBytes;
    return result;
  };
  return Object.freeze({
    kind: o.kind,
    header,
    get closed() {
      return owner.closed;
    },
    api: Object.freeze({
      source: () => owner.state().source as ClariusRawSource<P>,
      headerBytes: () => Uint8Array.from(owner.state().headerBytes),
      get lastCloseResult() {
        return lastCloseResult;
      },
    }),
    close,
    async read(): Promise<ClariusRawReading<K>> {
      try {
        return await owner.run(async (s, life) => {
          if (next === s.header.numFrames)
            return { header: s.header, frame: null, done: true };
          const f = await frame(s, next, life);
          next++;
          return {
            header: s.header,
            frame: f,
            done: next === s.header.numFrames,
          };
        });
      } catch (e) {
        if (owner.closed) await close();
        throw e;
      }
    },
    async readFrame(index: number) {
      uint(index, 0, header.numFrames - 1);
      try {
        return await owner.run((s, life) => frame(s, index, life));
      } catch (e) {
        if (owner.closed) await close();
        throw e;
      }
    },
    async seek(index: number) {
      uint(index, 0, header.numFrames);
      await owner.run(async () => {
        next = index;
      });
    },
    stats: () => ({
      nextFrame: next,
      framesRead,
      payloadBytesRead,
      cachedFrames: 0 as const,
      closed: owner.closed,
    }),
  });
}
/** Parse one already-decompressed native .raw recording. Custom range sources remain host-owned;
 * use clariusRawDevice's opener/close receipt to own an external file handle. Uint8Array snapshots once;
 * Blob/custom sources read only20-byte header then one frame per demand. No SDK or archive decompressor. */
export function openClariusRaw<
  P extends ClariusRawInput,
  K extends ClariusRawKind = "native",
>(
  input: P,
  options: ClariusRawOptions<K> = {},
): Promise<ClariusRawRecording<K, P>> {
  const o = rawOptions(options),
    { signal, ...parser } = o;
  let selected: P | undefined = input;
  return connectClariusRaw(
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
