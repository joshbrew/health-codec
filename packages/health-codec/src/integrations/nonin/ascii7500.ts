import { createSource, type SourceIdentity } from "../../core/index.js";
import { pullDevice, type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEvent, HealthEventBatch } from "../../api/types.js";
import {
  NoninError,
  type NoninLinkOptions,
  type NoninCloseReport,
  type NoninDiagnostics,
} from "./types.js";
import { noninInteger } from "./codec.js";
import { openByteSession } from "../../local/byte-session.js";

export type Nonin7500Model = "7500" | "7500FO";
/** No missing-value sentinel or per-reading validity bit is specified by the audited ASCII format. */
export interface Nonin7500Quantity<
  U extends "%" | "beats/min" = "%" | "beats/min",
> {
  /** Exact extracted token, excluding separator/padding whitespace. Original spacing stays in raw. */
  readonly token: string;
  /** Present only for a1..3 digit decimal token. Zero/out-of-display-range numbers remain unchanged. */
  readonly value?: number;
  readonly unit: U;
  readonly interpretation: "numeric" | "uninterpreted-token";
  readonly validity: "not-transmitted";
  /** Published display range, not clinical usability. Absent for a nonnumeric token. */
  readonly inDocumentedRange?: boolean;
}
interface LineBase<M extends Nonin7500Model> {
  /** Host-selected model, not an identity inferred from an advertising/header string. */
  readonly model: M;
  /** Owned original ASCII bytes, including CRLF. */
  readonly raw: Uint8Array;
  /** Exact printable ASCII/tab line body, excluding CRLF; startup header text is not parsed as a timestamp. */
  readonly text: string;
  readonly integrity: "ascii-crlf-only-no-checksum";
}
export type Nonin7500Line<M extends Nonin7500Model = Nonin7500Model> =
  LineBase<M> &
    (
      | {
          readonly kind: "reading";
          readonly pulseRate: Nonin7500Quantity<"beats/min">;
          readonly oxygenSaturation: Nonin7500Quantity<"%">;
          /** Native trailing asterisk only. No software button write or physiological event inference. */
          readonly eventMarker: boolean;
          readonly nominalRecordRateHz: 1;
        }
      | { readonly kind: "text" }
    );
export interface Nonin7500Diagnostics extends NoninDiagnostics {
  /** All complete native lines, including text; not a physiological sample count. */
  readonly acceptedLines: number;
  readonly readingLines: number;
  readonly textLines: number;
}
export interface Nonin7500Options<
  M extends Nonin7500Model = Nonin7500Model,
> extends NoninLinkOptions {
  readonly model: M;
  /** Including CRLF:default256,32..4096. Input chunks remain independently bounded. */
  readonly maxLineBytes?: number;
}
export interface Nonin7500Batch<M extends Nonin7500Model = Nonin7500Model> {
  readonly source: SourceIdentity;
  readonly packet: Nonin7500Line<M>;
  readonly receivedTimeMs: number;
  /** Accepted local line order includes header/text lines. No native sequence counter is supplied. */
  readonly receivedPacketIndex: number;
  readonly diagnostics: Nonin7500Diagnostics;
  readonly clock: "host-receipt-no-device-clock";
  readonly lossDetection: "ascii-crlf-only-no-sample-counter";
}
export interface Nonin7500Connection<
  M extends Nonin7500Model = Nonin7500Model,
> {
  readonly closed: boolean;
  /** Consume a native text or measurement line. No background drain. */
  read(): Promise<Nonin7500Batch<M>>;
  stats(): Nonin7500Diagnostics;
  close(): Promise<NoninCloseReport>;
}
const model = (m: Nonin7500Model) => {
  if (m !== "7500" && m !== "7500FO") throw new NoninError("input");
  return m;
};
function ownedBytes(input: Uint8Array, max: number) {
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer))
    throw new NoninError("input");
  if (input.length > max) throw new NoninError("capacity");
}
const quantity = <U extends "%" | "beats/min">(
  token: string,
  unit: U,
  min: number,
  max: number,
): Nonin7500Quantity<U> => {
  token = token.trim();
  if (!/^\d{1,3}$/.test(token))
    return {
      token,
      unit,
      interpretation: "uninterpreted-token",
      validity: "not-transmitted",
    };
  const value = Number(token);
  return {
    token,
    unit,
    value,
    inDocumentedRange: value >= min && value <= max,
    interpretation: "numeric",
    validity: "not-transmitted",
  };
};
/** Audited7500/7500FO ASCII serial line only. No OEM bit fields, missing sentinels, quality, date grammar or UTC conversion are invented.
 * Native field tokens/padding are preserved; unknown at-most3-character tokens stay uninterpreted, not zero/null.
 */
export function decodeNonin7500Line<const M extends Nonin7500Model>(
  selectedModel: M,
  input: Uint8Array,
  maxLineBytes = 256,
): Nonin7500Line<M> {
  model(selectedModel);
  noninInteger(maxLineBytes, 32, 4096);
  ownedBytes(input, maxLineBytes);
  if (input.length < 2 || input.at(-2) !== 13 || input.at(-1) !== 10)
    throw new NoninError("format");
  let text = "";
  for (let i = 0; i < input.length - 2; i++) {
    const n = input[i];
    if (n !== 9 && (n < 32 || n > 126)) throw new NoninError("format");
    text += String.fromCharCode(n);
  }
  const base = {
    model: selectedModel,
    raw: Uint8Array.from(input),
    text,
    integrity: "ascii-crlf-only-no-checksum" as const,
  };
  if (!text.trimStart().startsWith("SPO2=")) return { ...base, kind: "text" };
  const match = /^[ \t]*SPO2=(.*?)[ \t]+HR=(.*?)[ \t]*(\*)?[ \t]*$/.exec(text);
  if (
    !match ||
    [match[1], match[2]].some(
      (v) => v.trim().length > 3 || /[\s*=]/.test(v.trim()),
    )
  )
    throw new NoninError("format");
  return {
    ...base,
    kind: "reading",
    oxygenSaturation: quantity(match[1], "%", 0, 100),
    pulseRate: quantity(match[2], "beats/min", 18, 321),
    eventMarker: match[3] !== undefined,
    nominalRecordRateHz: 1,
  };
}
/** Fixed bounded line assembler with exact consumed-byte pause/resume. Malformed framing is terminal; no silent resynchronization. */
export function createNonin7500Decoder<const M extends Nonin7500Model>(
  selectedModel: M,
  options: { readonly maxLineBytes?: number } = {},
) {
  model(selectedModel);
  const max = noninInteger(options.maxLineBytes ?? 256, 32, 4096),
    assembly = new Uint8Array(max);
  let used = 0,
    received = 0,
    accepted = 0,
    readings = 0,
    texts = 0,
    errors = 0,
    terminal: NoninError | undefined,
    feeding = false;
  return Object.freeze({
    stats: (): Nonin7500Diagnostics => ({
      receivedBytes: received,
      acceptedPackets: accepted,
      acceptedLines: accepted,
      readingLines: readings,
      textLines: texts,
      framingErrors: errors,
      checksumErrors: 0,
      discardedBytes: 0,
      discardedPackets: 0,
      pendingBytes: used,
    }),
    feed(input: Uint8Array, emit: (line: Nonin7500Line<M>) => boolean | void) {
      if (terminal) throw terminal;
      if (feeding) throw new NoninError("busy");
      ownedBytes(input, 1048576);
      if (typeof emit !== "function") throw new NoninError("input");
      feeding = true;
      try {
        for (let i = 0; i < input.length; i++) {
          if (used === max) throw new NoninError("capacity");
          const byte = input[i];
          received++;
          assembly[used++] = byte;
          if (byte === 10) {
            const line = decodeNonin7500Line(
              selectedModel,
              assembly.subarray(0, used),
              max,
            );
            used = 0;
            accepted++;
            line.kind === "reading" ? readings++ : texts++;
            if (emit(line) === false) return i + 1;
          } else if (
            (byte !== 13 && byte !== 9 && (byte < 32 || byte > 126)) ||
            (used > 1 && assembly[used - 2] === 13)
          )
            throw new NoninError("format");
        }
        return input.length;
      } catch (e) {
        terminal = e instanceof NoninError ? e : new NoninError("transport");
        if (terminal.code === "format" || terminal.code === "capacity")
          errors++;
        throw terminal;
      } finally {
        feeding = false;
      }
    },
  });
}
/** Read-only9600-baud,8-data-bit,2-stop-bit route. Host provides the7500SC/serial settings or an authorized byte tunnel.
 * Shared ownership/deadline/abort/close logic also prevents stealing a port from an OEM III connection.
 */
export async function connectNonin7500<const M extends Nonin7500Model>(
  input: Nonin7500Options<M>,
): Promise<Nonin7500Connection<M>> {
  const o = { ...input };
  return openByteSession(
    o,
    createNonin7500Decoder(o.model, o),
    (packet, meta) => ({
      ...meta,
      packet,
      clock: "host-receipt-no-device-clock" as const,
      lossDetection: "ascii-crlf-only-no-sample-counter" as const,
    }),
    32,
    NoninError,
  );
}
/** Existing canonical event envelope. Marker uses received-line order; native header calendars are opaque and never asserted as UTC. */
export function nonin7500Events<M extends Nonin7500Model>(
  batch: Nonin7500Batch<M>,
): HealthEventBatch<Nonin7500Batch<M>> {
  const events: HealthEvent[] =
    batch.packet.kind === "reading" && batch.packet.eventMarker
      ? [
          {
            clock: {
              kind: "sample",
              index: batch.receivedPacketIndex,
              clockId:
                JSON.stringify([
                  batch.source.connectionId,
                  batch.source.deviceId,
                ]) + ":received-line-order",
            },
            code: { system: "nonin:7500:serial", value: "event-marker" },
          },
        ]
      : [];
  return { data: { events }, raw: [batch], done: false };
}
type Routes<M extends Nonin7500Model> = {
  heartRate: {
    read: (c: Nonin7500Connection<M>) => Promise<Nonin7500Batch<M>>;
    select: (
      b: Nonin7500Batch<M>,
    ) => Nonin7500Quantity<"beats/min"> | undefined;
  };
  oxygenSaturation: {
    read: (c: Nonin7500Connection<M>) => Promise<Nonin7500Batch<M>>;
    select: (b: Nonin7500Batch<M>) => Nonin7500Quantity<"%"> | undefined;
  };
  events: {
    read: (c: Nonin7500Connection<M>) => Promise<Nonin7500Batch<M>>;
    select: (b: Nonin7500Batch<M>) => readonly HealthEvent[] | undefined;
  };
};
/** Same familiar common getters for an explicit7500-family model. Each getter consumes the next matching line.
 * Header/text lines stay available via.api.connection().read(); no PPG/quality/raw optical channels are supplied by this format.
 * Events wait for a native starred reading; use its raw packet to correlate the readings and marker in one line.
 */
export function nonin7500Device<const M extends Nonin7500Model>(
  selectedModel: M,
  input: Omit<Nonin7500Options<M>, "model" | "signal">,
): PullDeviceDefinition<
  Record<string, never>,
  Nonin7500Connection<M>,
  Nonin7500Batch<M>,
  Routes<M>
> {
  model(selectedModel);
  const o = { ...input, source: createSource(input.source) },
    read = (c: Nonin7500Connection<M>) => c.read();
  return pullDevice({
    id: "nonin:" + selectedModel + ":ascii",
    transport: "nonin-ascii",
    routes: {
      heartRate: {
        read,
        select: (b) =>
          b.packet.kind === "reading" ? b.packet.pulseRate : undefined,
      },
      oxygenSaturation: {
        read,
        select: (b) =>
          b.packet.kind === "reading" ? b.packet.oxygenSaturation : undefined,
      },
      events: {
        read,
        select: (b) => {
          const events = nonin7500Events(b).data.events;
          return events.length ? events : undefined;
        },
      },
    },
    connect(setup: Record<string, never>, signal: AbortSignal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new NoninError("ownership");
      return connectNonin7500({ ...o, model: selectedModel, signal });
    },
  });
}
