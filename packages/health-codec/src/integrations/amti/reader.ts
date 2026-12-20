import {
  binaryFile,
  fileBytes,
  HealthImportError as E,
  type BinaryFileSource,
} from "../../files/binary.js";
import { createOwnedFileSession } from "../../files/owned-input.js";
import { amtiMain, amtiHeader } from "./header.js";
import { validateAmtiBsfOptions } from "./options.js";
import {
  AmtiError,
  type AmtiErrorCode,
  type AmtiBsfOptions,
  type AmtiBsfInput,
  type AmtiBsfFile,
  type AmtiBsfHeader,
} from "./types.js";
const error = (e: unknown) => {
  if (e instanceof AmtiError) return e;
  const code = (e as { code?: string })?.code;
  return new AmtiError(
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
      : "transport") as AmtiErrorCode,
    e instanceof E && Number.isSafeInteger(e.offset) && e.offset >= 0
      ? e.offset
      : 0,
  );
};
/** Bounded readonly observed BSF105 reader. Reuses the canonical binary/session
 * owners;no native backend,global registry,prefetch or participant inference. */
export async function openAmtiBsf(
  input: AmtiBsfInput,
  options: AmtiBsfOptions,
): Promise<AmtiBsfFile> {
  const o = validateAmtiBsfOptions(options),
    signal = o.signal ?? new AbortController().signal;
  if (signal.aborted) throw new AmtiError("aborted");
  const owner = createOwnedFileSession<
    AmtiBsfInput,
    { file: BinaryFileSource; size: number; header: AmtiBsfHeader; row: number }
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
        if (file.size < 972) throw new E("truncated");
        const size = file.size;
        if (size > o.maxFileBytes) throw new E("capacity");
        const read = async (at: number, n: number) => {
          const b = await fileBytes(file, at, n, signal);
          if (
            file.size !== size ||
            b.buffer.byteLength >
              Math.max(972 + 948 * o.maxInstruments, o.maxBatchBytes)
          )
            throw new E("format", at);
          return b.slice();
        };
        const prefix = await read(0, 972),
          v = new DataView(prefix.buffer);
        if (v.getInt32(0, true) !== 105) throw new E("unsupported");
        const m = amtiMain(prefix.subarray(4)),
          count = m.num_of_plats + m.num_of_instrs;
        if (m.num_of_plats < 0 || m.num_of_instrs < 0 || count < 1)
          throw new E("format");
        if (count > o.maxInstruments) throw new E("capacity");
        const n = 972 + 948 * count;
        if (n > size) throw new E("truncated");
        const raw = new Uint8Array(n);
        raw.set(prefix);
        raw.set(await read(972, 948 * count), 972);
        const header = amtiHeader(raw, o.maxRows),
          dataBytes = header.sampleCount * header.channels * 8;
        if (
          !Number.isSafeInteger(dataBytes) ||
          header.channels * 8 > o.maxBatchBytes
        )
          throw new E("capacity");
        if (n + dataBytes !== size)
          throw new E(n + dataBytes > size ? "truncated" : "format", n);
        return { file, size, header, row: 0 };
      },
    },
    signal,
  );
  try {
    await owner.ready;
  } catch (e) {
    await owner.close();
    throw error(e);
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
        throw error(e);
      }
    },
    async read() {
      try {
        return await owner.run(async (s, signal) => {
          if (s.row === s.header.sampleCount) return null;
          if (s.file.size !== s.size) throw new E("format");
          const rows = Math.min(
              o.batchRows,
              Math.floor(o.maxBatchBytes / (s.header.channels * 8)),
              s.header.sampleCount - s.row,
            ),
            length = rows * s.header.channels * 8,
            at = s.header.dataOffset + s.row * s.header.channels * 8;
          const b = await fileBytes(s.file, at, length, signal);
          if (s.file.size !== s.size || b.buffer.byteLength > o.maxBatchBytes)
            throw new E("format", at);
          const raw = b.slice(),
            v = new DataView(raw.buffer),
            values = new Float64Array(rows * s.header.channels),
            finite = new Uint8Array(values.length);
          for (let j = 0; j < values.length; j++) {
            values[j] = v.getFloat64(j * 8, true);
            finite[j] = Number.isFinite(values[j]) ? 1 : 0;
          }
          const rowStart = s.row;
          s.row += rows;
          return {
            source: o.source,
            header: s.header,
            rowStart,
            rows,
            shape: Object.freeze([rows, s.header.channels] as const),
            values,
            finite,
            raw,
            done: s.row === s.header.sampleCount,
          };
        });
      } catch (e) {
        const failure = error(e);
        if (failure.code !== "busy") await owner.close();
        throw failure;
      }
    },
    async close() {
      const r = await owner.close();
      return { ...r, hostSourceClosed: false as const };
    },
  });
}
