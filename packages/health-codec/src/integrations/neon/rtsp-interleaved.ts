import { neonBytes, neonInteger } from "./codec.js";
import { NeonError } from "./models.js";

export interface NeonRtspInterleavedOptions {
  /** Default1MiB,max8MiB retained input chunks,including consumed portions of a partially retained chunk. */ readonly maxBufferedBytes?: number;
  /** Default32KiB,max64KiB ASCII RTSP header,including terminator. Separate reusable header scratch. */ readonly maxHeaderBytes?: number;
  /** Default256KiB,max1MiB RTSP body. */ readonly maxBodyBytes?: number;
  /** Default65535,max65535 per RFC2326's16bit interleaved length. */ readonly maxPacketBytes?: number;
  /** Default1024,max65536 input chunks contributing to one incomplete record. */ readonly maxFragments?: number;
  /** Default256,max4096 records per push,so a single input cannot allocate an unbounded output list. */ readonly maxRecordsPerPush?: number;
}
export type NeonRtspInterleavedRecord =
  | {
      readonly kind: "response";
      readonly status: number;
      readonly headers: Readonly<Record<string, string>>;
      readonly body: Uint8Array;
      readonly raw: Uint8Array;
    }
  | {
      readonly kind: "interleaved";
      readonly channel: number;
      readonly bytes: Uint8Array;
      /** Exact dollar/channel/uint16BE header plus packet. */ readonly raw: Uint8Array;
    };
export interface NeonRtspInterleavedDecoder {
  readonly closed: boolean;
  /** Snapshot arbitrary binary chunks;message boundaries carry no RTSP framing meaning. Syntax/budget faults are terminal. */
  push(bytes: Uint8Array): readonly NeonRtspInterleavedRecord[];
  /** Reject a truncated final record. */ finish(): void;
  close(): void;
  stats(): {
    readonly partial: boolean;
    readonly completedRecords: number;
    readonly bufferedBytes: number;
    readonly retainedChunkBytes: number;
    readonly fragments: number;
  };
}
/** Independent response-only RTSP1 + RFC2326 interleaved parser. No Buffer,network,SDK or eager backend.
 * Header bytes are scanned once;body/fragments are copied once on completion,without repeated concatenation.
 * Folded/duplicate headers,invalid lengths and server requests are not accepted. Native decimal text survives raw/headers.
 */
export function createNeonRtspInterleavedDecoder(
  options: NeonRtspInterleavedOptions = {},
): NeonRtspInterleavedDecoder {
  const maxBuffered = neonInteger(
      options.maxBufferedBytes ?? 1024 ** 2,
      1024,
      8 * 1024 ** 2,
    ),
    maxHeader = neonInteger(options.maxHeaderBytes ?? 32768, 32, 65536),
    maxBody = neonInteger(options.maxBodyBytes ?? 262144, 0, 1024 ** 2),
    maxPacket = neonInteger(options.maxPacketBytes ?? 65535, 1, 65535),
    maxFragments = neonInteger(options.maxFragments ?? 1024, 1, 65536),
    maxRecords = neonInteger(options.maxRecordsPerPush ?? 256, 1, 4096);
  let closed = false,
    head = 0,
    available = 0,
    retained = 0,
    fragments = 0,
    completed = 0,
    state:
      | "start"
      | "packet-header"
      | "packet-body"
      | "control-header"
      | "control-body" = "start",
    prefixUsed = 0,
    headerUsed = 0,
    rolling = 0,
    length = 0,
    status = 0,
    headers: Readonly<Record<string, string>> | undefined,
    header: Uint8Array | undefined;
  const chunks: { bytes: Uint8Array; offset: number }[] = [],
    prefix = new Uint8Array(4);
  function close() {
    closed = true;
    chunks.length = 0;
    head = available = retained = fragments = prefixUsed = headerUsed = 0;
    header = undefined;
    headers = undefined;
    state = "start";
  }
  const check = () => {
    if (closed) throw new NeonError("closed");
  };
  function take(count: number, target: Uint8Array, targetOffset = 0) {
    while (count) {
      const part = chunks[head],
        n = Math.min(count, part.bytes.length - part.offset);
      target.set(
        part.bytes.subarray(part.offset, part.offset + n),
        targetOffset,
      );
      part.offset += n;
      targetOffset += n;
      count -= n;
      available -= n;
      if (part.offset === part.bytes.length) {
        retained -= part.bytes.length;
        chunks[head++] = undefined!;
      }
    }
    if (head && head === chunks.length) {
      chunks.length = 0;
      head = 0;
    } else if (head >= 1024 && head > chunks.length / 2) {
      chunks.splice(0, head);
      head = 0;
    }
  }
  function controlHeader() {
    const lines = new TextDecoder("utf-8", { fatal: true })
        .decode(header!.subarray(0, headerUsed - 4))
        .split("\r\n"),
      match = /^RTSP\/1\.0 ([1-5][0-9]{2})(?: [\x20-\x7e]*)?$/.exec(
        lines.shift()!,
      );
    if (!match) throw new NeonError("format");
    status = Number(match[1]);
    const values: Record<string, string> = Object.create(null);
    for (const line of lines) {
      const m = /^([!#$%&'*+.^_`|~0-9A-Za-z-]+):[ \t]*([\x20-\x7e\t]*)$/.exec(
        line,
      );
      if (!m) throw new NeonError("format");
      const key = m[1].toLowerCase();
      if (Object.hasOwn(values, key)) throw new NeonError("format");
      values[key] = m[2].trim();
    }
    const declared = values["content-length"] ?? "0";
    if (!/^[0-9]+$/.test(declared)) throw new NeonError("format");
    length = Number(declared);
    if (!Number.isSafeInteger(length) || length > maxBody)
      throw new NeonError("capacity");
    headers = Object.freeze(values);
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    close,
    push(input: Uint8Array) {
      check();
      try {
        if (!(input instanceof Uint8Array) || input.length === 0)
          throw new NeonError("input");
        if (retained + input.length > maxBuffered)
          throw new NeonError("capacity");
        const bytes = neonBytes(input, maxBuffered);
        chunks.push({ bytes, offset: 0 });
        available += bytes.length;
        retained += bytes.length;
        if (++fragments > maxFragments) throw new NeonError("capacity");
        const results: NeonRtspInterleavedRecord[] = [];
        for (;;) {
          if (state === "start") {
            if (!available) break;
            if (results.length >= maxRecords) throw new NeonError("capacity");
            const first = chunks[head].bytes[chunks[head].offset];
            if (first === 36) {
              state = "packet-header";
              prefixUsed = 0;
            } else if (first === 82) {
              state = "control-header";
              header ??= new Uint8Array(maxHeader);
              headerUsed = rolling = 0;
            } else throw new NeonError("format");
          }
          if (state === "packet-header") {
            const n = Math.min(4 - prefixUsed, available);
            take(n, prefix, prefixUsed);
            prefixUsed += n;
            if (prefixUsed < 4) break;
            length = prefix[2] * 256 + prefix[3];
            if (!length) throw new NeonError("format");
            if (length > maxPacket) throw new NeonError("capacity");
            state = "packet-body";
          }
          if (state === "packet-body") {
            if (available < length) break;
            const raw = new Uint8Array(4 + length);
            raw.set(prefix);
            take(length, raw, 4);
            results.push({
              kind: "interleaved",
              channel: prefix[1],
              bytes: raw.subarray(4),
              raw,
            });
            completed++;
            state = "start";
            prefixUsed = 0;
            fragments = available ? 1 : 0;
            continue;
          }
          if (state === "control-header") {
            while (available) {
              if (headerUsed >= maxHeader) throw new NeonError("capacity");
              take(1, header!, headerUsed);
              const byte = header![headerUsed++];
              if (
                byte !== 13 &&
                byte !== 10 &&
                byte !== 9 &&
                (byte < 32 || byte > 126)
              )
                throw new NeonError("format");
              rolling = ((rolling << 8) | byte) >>> 0;
              if (rolling === 0x0d0a0d0a) {
                controlHeader();
                state = "control-body";
                break;
              }
            }
            if (state === "control-header") break;
          }
          if (state === "control-body") {
            if (available < length) break;
            const raw = new Uint8Array(headerUsed + length);
            raw.set(header!.subarray(0, headerUsed));
            take(length, raw, headerUsed);
            results.push({
              kind: "response",
              status,
              headers: headers!,
              body: raw.subarray(headerUsed),
              raw,
            });
            completed++;
            state = "start";
            headerUsed = 0;
            headers = undefined;
            fragments = available ? 1 : 0;
          }
        }
        return results;
      } catch (error) {
        close();
        throw error instanceof NeonError ? error : new NeonError("format");
      }
    },
    finish() {
      check();
      const partial = state !== "start" || available > 0;
      close();
      if (partial) throw new NeonError("format");
    },
    stats: () => ({
      partial: state !== "start" || available > 0,
      completedRecords: completed,
      bufferedBytes: available + prefixUsed + headerUsed,
      retainedChunkBytes: retained,
      fragments,
    }),
  });
}
