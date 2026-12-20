import {
  binaryFile,
  HealthImportError as E,
  type BinaryFileSource,
} from "../../files/binary.js";
import { createOwnedFileSession } from "../../files/owned-input.js";
import {
  telemedRange as range,
  telemedLittleEndian as littleEndian,
} from "./file-input.js";
import {
  channelOptions,
  decodeTelemedChannelHeader,
  fields,
  integer,
  prefix,
} from "./channel-codec.js";
import type {
  TelemedChannelInput,
  TelemedChannelOptions,
  TelemedChannelDeviceOptions,
  TelemedChannelRecording,
  TelemedChannelHeader,
  TelemedChannelSource,
  TelemedChannelFrame,
} from "./channel-types.js";
interface State {
  source: BinaryFileSource;
  size: number;
  header: TelemedChannelHeader;
}
/** Internal owned input workflow shared by direct/common use. Two bounded header reads during setup;no frame prefetch. */
export async function connectTelemedChannel<
  Input,
  P extends TelemedChannelInput,
>(
  input: Input,
  configuration: TelemedChannelDeviceOptions<Input, P>,
  signal: AbortSignal,
): Promise<TelemedChannelRecording<P>> {
  const c = fields(configuration, [
    "open",
    ...[
      "maxFileBytes",
      "maxFrameBytes",
      "maxHeaderBytes",
      "maxFrames",
      "timeoutMs",
      "closeTimeoutMs",
    ],
  ]);
  if (typeof c.open !== "function") throw new E("input");
  const { open, ...limits } = c,
    o = channelOptions(limits);
  let next = 0,
    framesRead = 0,
    payloadBytesRead = 0;
  const owner = createOwnedFileSession<Input, State, P>(
    input,
    {
      open: open as TelemedChannelDeviceOptions<Input, P>["open"],
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      initialize: async (selected, life) => {
        const size =
          selected instanceof Uint8Array ? selected.byteLength : selected?.size;
        if (!Number.isSafeInteger(size) || size < 54) throw new E("truncated");
        if (size > o.maxFileBytes) throw new E("capacity");
        const source =
          selected instanceof Uint8Array ||
          (typeof Blob !== "undefined" && selected instanceof Blob)
            ? binaryFile(selected as Uint8Array | Blob)
            : (selected as BinaryFileSource);
        if (!source || typeof source.read !== "function") throw new E("input");
        const first = Uint8Array.from(await range(source, size, 0, 54, life)),
          layout = prefix(first, o);
        if (layout.totalBytes !== size)
          throw new E(layout.totalBytes > size ? "truncated" : "format");
        const raw = new Uint8Array(layout.headerBytes);
        raw.set(first);
        raw.set(
          await range(source, size, 54, layout.headerBytes - 54, life),
          54,
        );
        return { source, size, header: decodeTelemedChannelHeader(raw, o) };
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
  const frame = async (
    s: State,
    index: number,
    life: AbortSignal,
  ): Promise<TelemedChannelFrame> => {
    integer(index, 0, header.frames - 1);
    const offset = header.headerBytes + index * header.frameBytes,
      raw = Uint8Array.from(
        await range(s.source, s.size, offset, header.frameBytes, life),
      );
    let samples: Int16Array;
    if (littleEndian) samples = new Int16Array(raw.buffer);
    else {
      samples = new Int16Array(raw.length / 2);
      const d = new DataView(raw.buffer);
      for (let i = 0; i < samples.length; i++)
        samples[i] = d.getInt16(i * 2, true);
    }
    framesRead++;
    payloadBytesRead += raw.byteLength;
    return Object.freeze({
      index,
      offset,
      header,
      kind: "channel-rf",
      unit: "native-digital-counts",
      order: "beam-channel-sample",
      shape: header.shape,
      samples,
      raw,
    });
  };
  const run = async <T>(
    work: (state: State, life: AbortSignal) => Promise<T>,
  ) => {
    try {
      return await owner.run(work);
    } catch (error) {
      if (owner.closed) await close();
      throw error;
    }
  };
  return Object.freeze({
    header,
    get closed() {
      return owner.closed;
    },
    api: Object.freeze({
      source: () => owner.state().source as TelemedChannelSource<P>,
      headerBytes: () => new Uint8Array(header.raw),
      get lastCloseResult() {
        return lastCloseResult;
      },
    }),
    close,
    read: () =>
      run(async (s, life) => {
        if (next === header.frames) return { header, frame: null, done: true };
        const f = await frame(s, next, life);
        next++;
        return { header, frame: f, done: next === header.frames };
      }),
    readFrame: async (index: number) => {
      integer(index, 0, header.frames - 1);
      return run((s, life) => frame(s, index, life));
    },
    seek: async (index: number) => {
      integer(index, 0, header.frames);
      await run(async () => {
        next = index;
      });
    },
    stats: () =>
      Object.freeze({
        nextFrame: next,
        framesRead,
        payloadBytesRead,
        cachedFrames: 0 as const,
        closed: owner.closed,
      }),
  });
}
/** Browser-native finite CH0001 playback. Blob/range sources load only the header during setup and one frame per demand.
 * Direct custom sources remain host-owned;use the common opener's close receipt to own an external file handle. */
export function openTelemedChannel<P extends TelemedChannelInput>(
  input: P,
  options: TelemedChannelOptions = {},
): Promise<TelemedChannelRecording<P>> {
  const { signal, ...limits } = channelOptions(options);
  let selected: P | undefined = input;
  return connectTelemedChannel(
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
