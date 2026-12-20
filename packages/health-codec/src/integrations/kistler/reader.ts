import {
  binaryFile,
  fileBytes,
  HealthImportError as E,
  type BinaryFileSource,
} from "../../files/binary.js";
import { createOwnedFileSession } from "../../files/owned-input.js";
import {
  KistlerError,
  type KistlerErrorCode,
  type KistlerDatInput,
  type KistlerDatOptions,
  type KistlerDatFile,
  type KistlerDatHeader,
  type KistlerDatRange,
} from "./types.js";
import { validateKistlerDatOptions } from "./options.js";
import { readKistlerHeader } from "./header.js";
const safe = (e: unknown) => {
  if (e instanceof KistlerError) return e;
  const code = (e as { code?: string })?.code;
  return new KistlerError(
    ([
      "input",
      "format",
      "capacity",
      "truncated",
      "unsupported",
      "aborted",
      "deadline",
      "closed",
      "busy",
      "transport",
    ].includes(code ?? "")
      ? code
      : "transport") as KistlerErrorCode,
    e instanceof E && Number.isSafeInteger(e.offset) && e.offset >= 0
      ? e.offset
      : 0,
  );
};
/** Bounded finite reader for the observed DLL1 single-device DAT layout.
 * Original channel-major Float32 values/polarity and all header bytes retained.
 * No SDK, worker, calibration, geometry transform or force-unit inference. */
export async function openKistlerDat(
  input: KistlerDatInput,
  options: KistlerDatOptions,
): Promise<KistlerDatFile> {
  const o = validateKistlerDatOptions(options),
    signal = o.signal ?? new AbortController().signal;
  if (signal.aborted) throw new KistlerError("aborted");
  const owner = createOwnedFileSession<
    KistlerDatInput,
    {
      file: BinaryFileSource;
      size: number;
      header: KistlerDatHeader;
      row: number;
    }
  >(
    input,
    {
      open: () => ({ input }),
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      initialize: async (input, signal) => {
        let file: BinaryFileSource;
        if (input instanceof Uint8Array) {
          if (
            !(input.buffer instanceof ArrayBuffer) ||
            input.buffer.byteLength > o.maxMemoryBytes ||
            input.length > o.maxFileBytes
          )
            throw new E("capacity");
          file = binaryFile(input);
        } else if (typeof Blob !== "undefined" && input instanceof Blob) {
          if (input.size > o.maxFileBytes) throw new E("capacity");
          file = binaryFile(input);
        } else file = input as BinaryFileSource;
        if (
          !file ||
          typeof file.read !== "function" ||
          !Number.isSafeInteger(file.size) ||
          file.size < 0
        )
          throw new E("input");
        const size = file.size;
        if (size > o.maxFileBytes) throw new E("capacity");
        const read = async (at: number, n: number) => {
          if (file.size !== size) throw new E("format", at);
          const b = await fileBytes(file, at, n, signal);
          if (file.size !== size || b.buffer.byteLength > 65536)
            throw new E("format", at);
          return b.slice();
        };
        const header = await readKistlerHeader(read, o.maxRows),
          end = header.dataOffset + header.sampleCount * 32;
        if (end !== size)
          throw new E(
            end > size ? "truncated" : "unsupported",
            header.dataOffset,
          );
        return { file, size, header, row: 0 };
      },
    },
    signal,
  );
  try {
    await owner.ready;
  } catch (e) {
    await owner.close();
    throw safe(e);
  }
  return Object.freeze({
    source: o.source,
    get closed() {
      return owner.closed;
    },
    metadata() {
      try {
        return owner.state().header;
      } catch (e) {
        throw safe(e);
      }
    },
    async read() {
      try {
        return await owner.run(async (s, signal) => {
          if (s.row === s.header.sampleCount) return null;
          const rows = Math.min(
              o.batchRows,
              Math.floor(o.maxBatchBytes / 32),
              s.header.sampleCount - s.row,
            ),
            raw = new Uint8Array(rows * 32),
            ranges: KistlerDatRange[] = [];
          for (let channel = 0; channel < 8; channel++) {
            const fileOffset =
                s.header.dataOffset +
                (channel * s.header.sampleCount + s.row) * 4,
              length = rows * 4,
              batchByteOffset = channel * length;
            if (s.file.size !== s.size) throw new E("format", fileOffset);
            const b = await fileBytes(s.file, fileOffset, length, signal);
            if (s.file.size !== s.size || b.buffer.byteLength > o.maxBatchBytes)
              throw new E("format", fileOffset);
            raw.set(b, batchByteOffset);
            ranges.push(
              Object.freeze({ channel, fileOffset, length, batchByteOffset }),
            );
          }
          const v = new DataView(raw.buffer),
            values = new Float32Array(rows * 8),
            finite = new Uint8Array(rows * 8);
          for (let j = 0; j < values.length; j++) {
            values[j] = v.getFloat32(j * 4, true);
            finite[j] = Number.isFinite(values[j]) ? 1 : 0;
          }
          const rowStart = s.row;
          s.row += rows;
          return {
            source: o.source,
            header: s.header,
            rowStart,
            rows,
            shape: Object.freeze([8, rows] as const),
            layout: "channel-major" as const,
            values,
            finite,
            raw,
            ranges: Object.freeze(ranges),
            done: s.row === s.header.sampleCount,
          };
        });
      } catch (e) {
        const error = safe(e);
        if (error.code !== "busy") await owner.close();
        throw error;
      }
    },
    async close() {
      return { ...(await owner.close()), hostSourceClosed: false as const };
    },
  });
}
