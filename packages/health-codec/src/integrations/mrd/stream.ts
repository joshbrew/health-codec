import {
  MrdError,
  type MrdOptions,
  type MrdByteSource,
  type MrdRecord,
  type MrdRecording,
} from "./types.js";
import { mrdProtocolSchema, mrdNoiseSchema } from "./schema.js";
import { limits, Budget, fail, utf8 } from "./shared.js";
import { Cursor, binaryValue } from "./binary.js";
import { parseLine, jsonValue, object, schemaEqual } from "./ndjson.js";
import type { MrdHeader, MrdStreamItem, MrdNoiseCovariance } from "./model.js";
/** Owned finite/session parser; one outstanding next(), no prefetch, no schema evaluation or external dependencies. Source close/read must cooperate with cancellation. */
export function openMrd(
  source: MrdByteSource,
  options: MrdOptions,
): MrdRecording {
  const lim = limits(options);
  if (
    !source ||
    typeof source.read !== "function" ||
    typeof source.close !== "function"
  )
    fail("input");
  if (options.signal?.aborted) fail("aborted");
  const controller = new AbortController(),
    c = new Cursor(source, lim, controller.signal),
    protocol = options.protocol ?? "Mrd",
    schema = protocol === "Mrd" ? mrdProtocolSchema : mrdNoiseSchema;
  let closed = false,
    ended = false,
    reading = false,
    closing: Promise<void> | undefined,
    records = 0;
  const abort = () => void close().catch(() => {});
  options.signal?.addEventListener("abort", abort, { once: true });
  function close() {
    if (closing) return closing;
    closed = true;
    controller.abort();
    c.release();
    options.signal?.removeEventListener("abort", abort);
    return (closing = Promise.resolve()
      .then(() => source.close())
      .catch(() => fail("io")));
  }
  const budget = () => new Budget(lim);
  async function line() {
    c.begin();
    if (!(await c.line())) return null;
    return c.end();
  }
  const valueLine = (raw: Uint8Array, b: Budget) => parseLine(utf8(raw), b);
  async function* iterate(): AsyncGenerator<MrdRecord> {
    try {
      if (options.format === "binary") {
        c.begin();
        const prefix = await c.take(9);
        if (String.fromCharCode(...prefix.subarray(0, 5)) !== "yardl")
          fail("format");
        if (
          new DataView(prefix.buffer, prefix.byteOffset + 5, 4).getInt32(
            0,
            true,
          ) !== 1
        )
          fail("version");
        const actual = await c.string(lim.maxSchemaBytes);
        if (actual !== schema) fail("schema");
        yield {
          kind: "schema",
          format: "binary",
          protocol,
          schema: actual,
          raw: c.end(),
        };
        c.begin();
        if (protocol === "Mrd") {
          const data = (await binaryValue(
            c,
            [null, "Mrd.Header"],
            budget(),
          )) as MrdHeader | null;
          yield { kind: "header", data, raw: c.end() };
          let block = 0n,
            index = 0n;
          while (true) {
            c.begin();
            if (block === 0n) block = await c.unsigned();
            if (block === 0n) break;
            const data = (await binaryValue(
              c,
              "Mrd.StreamItem",
              budget(),
            )) as MrdStreamItem;
            block--;
            yield { kind: "data", index: index++, data, raw: c.end() };
          }
        } else {
          const data = (await binaryValue(
            c,
            "Mrd.NoiseCovariance",
            budget(),
          )) as MrdNoiseCovariance;
          yield { kind: "noiseCovariance", data, raw: c.end() };
          c.begin();
        }
        if (c.buffered()) fail("format");
        const raw = c.end();
        ended = true;
        await close();
        yield { kind: "end", raw };
      } else {
        const raw = await line();
        if (!raw) return fail("truncated");
        if (raw.length > lim.maxSchemaBytes) fail("bounds");
        const v = object(valueLine(raw, budget())),
          yardl = object(v.yardl);
        if (Object.keys(v).length !== 1 || Object.keys(yardl).length !== 2)
          fail("schema");
        if (!schemaEqual(yardl.version, 1)) fail("version");
        if (!schemaEqual(yardl.schema, JSON.parse(schema))) fail("schema");
        yield { kind: "schema", format: "ndjson", protocol, schema, raw };
        const rawValue = await line();
        if (!rawValue) return fail("truncated");
        const b = budget(),
          container = object(valueLine(rawValue, b)),
          field = protocol === "Mrd" ? "header" : "noiseCovariance";
        if (
          Object.keys(container).length !== 1 ||
          !Object.hasOwn(container, field)
        )
          fail("schema");
        if (protocol === "Mrd") {
          const data = jsonValue(
            container.header,
            [null, "Mrd.Header"],
            b,
          ) as MrdHeader | null;
          yield { kind: "header", data, raw: rawValue };
          let index = 0n;
          while (true) {
            const raw = await line();
            if (!raw) break;
            const b = budget(),
              v = object(valueLine(raw, b));
            if (Object.keys(v).length !== 1 || !Object.hasOwn(v, "data"))
              fail("schema");
            yield {
              kind: "data",
              index: index++,
              data: jsonValue(v.data, "Mrd.StreamItem", b) as MrdStreamItem,
              raw,
            };
          }
        } else {
          yield {
            kind: "noiseCovariance",
            data: jsonValue(
              container.noiseCovariance,
              "Mrd.NoiseCovariance",
              b,
            ) as MrdNoiseCovariance,
            raw: rawValue,
          };
          if (await line()) fail("format");
        }
        ended = true;
        await close();
        yield { kind: "end", raw: new Uint8Array(0) };
      }
    } catch (e) {
      if (e instanceof MrdError) throw e;
      throw new MrdError(options.signal?.aborted ? "aborted" : "io");
    } finally {
      await close();
    }
  }
  const iterator = iterate();
  const messages: AsyncIterableIterator<MrdRecord> = {
    [Symbol.asyncIterator]() {
      return this;
    },
    async next() {
      if (reading) fail("busy");
      if (ended) return { done: true, value: undefined };
      if (closed) fail(options.signal?.aborted ? "aborted" : "closed");
      reading = true;
      try {
        const r = await iterator.next();
        if (!r.done) {
          records++;
          if (r.value.kind === "end") await iterator.return(undefined);
        }
        return r;
      } finally {
        reading = false;
      }
    },
    async return() {
      ended = true;
      await close();
      await iterator.return(undefined);
      return { done: true, value: undefined };
    },
  };
  return Object.freeze({
    messages,
    get closed() {
      return closed;
    },
    close,
    stats: () =>
      Object.freeze({
        records,
        receivedBytes: c.received,
        bufferedBytes: c.buffered(),
        reading,
        closed,
      }),
  });
}
/** Browser Blob/File input. Reads only requested slices; no whole-recording snapshot or extension sniffing. */
export function mrdBlobSource(blob: Blob): MrdByteSource {
  if (
    typeof Blob === "undefined" ||
    !(blob instanceof Blob) ||
    !Number.isSafeInteger(blob.size)
  )
    return fail("input");
  let at = 0,
    closed = false;
  return {
    async read(max, signal) {
      if (!Number.isSafeInteger(max) || max <= 0) fail("input");
      if (signal?.aborted) fail("aborted");
      if (closed) fail("closed");
      if (at === blob.size) return null;
      const end = Math.min(blob.size, at + max),
        bytes = new Uint8Array(await blob.slice(at, end).arrayBuffer());
      if (signal?.aborted) fail("aborted");
      at = end;
      return bytes;
    },
    async close() {
      closed = true;
    },
  };
}
