import { createSource, type SourceIdentity } from "../../core/index.js";
import {
  openByteSession,
  runByteSessionIo,
  runByteSessionTask,
  type ReadOnlyBytePort,
  type ByteSessionCloseReport,
} from "../../local/byte-session.js";
import { createOpenLifuDecoder, decodeOpenLifuPacket } from "./codec.js";
import { decodeOpenLifuObservation } from "./telemetry.js";
import {
  fields,
  integer,
  encodeOpenLifuQuery,
  queryDescriptor,
  type OpenLifuQueryName,
  type OpenLifuQueryArgs,
  type OpenLifuQueryObservation,
} from "./queries.js";
import {
  OpenLifuError as E,
  type OpenLifuComponent,
  type OpenLifuObservation,
  type OpenLifuPacket,
} from "./types.js";
/** Structural port:Web Serial adapter,Node serial,TCP gateway or another explicitly authorized host transport. */
export interface OpenLifuPort extends ReadOnlyBytePort {
  write(bytes: Uint8Array): Promise<void>;
}
export interface OpenLifuReading<
  C extends OpenLifuComponent = OpenLifuComponent,
> {
  readonly component: C;
  readonly source: Readonly<SourceIdentity>;
  readonly observation: OpenLifuObservation<C>;
  /** Host time of the chunk completing this packet;not acquisition time. */ readonly receivedTimeMs: number;
  /** Host-delivered packet index,including unmatched packets;not a native clock. */ readonly receivedPacketIndex: number;
}
export interface OpenLifuReply<
  C extends OpenLifuComponent,
  K extends OpenLifuQueryName<C>,
> extends Omit<OpenLifuReading<C>, "observation"> {
  readonly observation: OpenLifuQueryObservation<C, K>;
  /** Owned exact read request. Selector/address and ID remain alongside the response. */ readonly request: OpenLifuPacket;
}
/** A checked reply that rejected or contradicted a read query;native response/request remain available. */
export class OpenLifuQueryError<
  C extends OpenLifuComponent = OpenLifuComponent,
> extends E {
  constructor(
    code: "device" | "response" | "correlation",
    readonly request: OpenLifuPacket,
    readonly response: OpenLifuReading<C>,
  ) {
    super(code, response.observation.packet.raw);
  }
}
export interface OpenLifuOptions<
  C extends OpenLifuComponent,
  P extends OpenLifuPort = OpenLifuPort,
> {
  readonly component: C;
  /** Host routing/ownership attribution,not a patient association inferred from hardware. */ readonly source: SourceIdentity;
  readonly openPort: (signal: AbortSignal) => P | Promise<P>;
  readonly signal?: AbortSignal;
  /** Whole setup/read/query budget,including writes and observers. Default15s,max300s. */ readonly timeoutMs?: number;
  /** Default2s,max30s. Unconfirmed native cleanup remains leased/quarantined. */ readonly closeTimeoutMs?: number;
  /** Default65536,max1MiB. No background reads or packet history. */ readonly maxChunkBytes?: number;
  /** Default4096;may narrow the selected SDK limit. */ readonly maxPayloadBytes?: number;
  /** First read ID,default1;wraps65534→1 like the selected SDK. No retries or parallel ID queue. */ readonly initialPacketId?: number;
  /** Default64,max4096 unmatched/ACK packets per query. Limits hot unsolicited sources. */ readonly maxUnmatchedPackets?: number;
  /** Awaited for every pulled packet. Returning pauses native consumption. Runs only during read/query.
   * Reentrant operations reject busy. Throw/abort/deadline closes the owned session. */
  readonly onPacket?: (
    reading: OpenLifuReading<C>,
    context: Readonly<{
      disposition: "passive" | "response" | "unmatched";
      request?: OpenLifuPacket;
    }>,
  ) => void | Promise<void>;
}
export interface OpenLifuConnection<
  C extends OpenLifuComponent,
  P extends OpenLifuPort = OpenLifuPort,
> {
  readonly component: C;
  readonly source: Readonly<SourceIdentity>;
  readonly closed: boolean;
  readonly api: {
    /** Original concrete port,including host-specific native tools. Direct calls must not race this session. */ port(): P;
    readonly lastCloseResult: ByteSessionCloseReport | undefined;
  };
  /** Passive packet demand;does not send any request. Exclusive with query(). */ read(): Promise<
    OpenLifuReading<C>
  >;
  /** One native read request;ID+command checked. No retries,fallbacks or automatic acquisition/control writes.
   * ACKs alone do not satisfy a data query. A device ERROR/NAK throws OpenLifuQueryError with native bytes. */
  query<K extends OpenLifuQueryName<C>>(
    name: K,
    ...args: OpenLifuQueryArgs<C, K>
  ): Promise<OpenLifuReply<C, K>>;
  stats(): Readonly<{
    packets: number;
    wireBytes: number;
    pendingBytes: number;
    partialBytes: number;
    capacityBytes: number;
    closed: boolean;
    queries: number;
    unmatchedPackets: number;
  }>;
  /** Releases host port/scratch;does not stop native transmission/acoustic activity. */ close(): Promise<ByteSessionCloseReport>;
}
/** Open one explicitly selected component/port. No chooser,identity guess,ping,startup query,background polling or SDK.
 * All read requests are empty-payload and whitelisted by packet type+opcode;setup itself sends no bytes. */
export async function connectOpenLifu<
  C extends OpenLifuComponent,
  P extends OpenLifuPort = OpenLifuPort,
>(input: OpenLifuOptions<C, P>): Promise<OpenLifuConnection<C, P>> {
  const o = fields(input, [
    "component",
    "source",
    "openPort",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
    "maxPayloadBytes",
    "initialPacketId",
    "maxUnmatchedPackets",
    "onPacket",
  ]);
  if (
    !["transmitter", "console"].includes(o.component as string) ||
    typeof o.openPort !== "function" ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal)) ||
    (o.onPacket !== undefined && typeof o.onPacket !== "function")
  )
    throw new E("input");
  const identity = fields(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  if (
    Object.keys(identity).length !== 4 ||
    Object.values(identity).some(
      (v) =>
        typeof v !== "string" ||
        !v.trim() ||
        v.length > 256 ||
        /[\x00-\x1f\x7f]/.test(v),
    )
  )
    throw new E("input");
  const source = createSource(identity as unknown as SourceIdentity),
    component = o.component as C;
  const timeoutMs = integer(
      o.timeoutMs === undefined ? 15000 : o.timeoutMs,
      1,
      300000,
    ),
    closeTimeoutMs = integer(
      o.closeTimeoutMs === undefined ? 2000 : o.closeTimeoutMs,
      1,
      30000,
    ),
    maxChunkBytes = integer(
      o.maxChunkBytes === undefined ? 65536 : o.maxChunkBytes,
      1,
      1048576,
    ),
    maxPayloadBytes = integer(
      o.maxPayloadBytes === undefined ? 4096 : o.maxPayloadBytes,
      0,
      4096,
    ),
    maxUnmatched = integer(
      o.maxUnmatchedPackets === undefined ? 64 : o.maxUnmatchedPackets,
      0,
      4096,
    );
  let nextId = integer(
      o.initialPacketId === undefined ? 1 : o.initialPacketId,
      1,
      65534,
    ),
    port!: P,
    queries = 0,
    unmatchedPackets = 0,
    busy = false,
    lastCloseResult: ByteSessionCloseReport | undefined,
    closing: Promise<ByteSessionCloseReport> | undefined;
  const decoder = createOpenLifuDecoder({ maxChunkBytes, maxPayloadBytes });
  let inner;
  try {
    inner = await openByteSession(
      {
        source,
        signal: o.signal as AbortSignal | undefined,
        timeoutMs,
        closeTimeoutMs,
        maxChunkBytes,
        openPort: async (signal) => {
          port = await (o.openPort as OpenLifuOptions<C, P>["openPort"])(
            signal,
          );
          return port;
        },
      },
      decoder,
      (packet, meta): OpenLifuReading<C> => ({
        component,
        source,
        observation: decodeOpenLifuObservation(packet, { component }),
        receivedTimeMs: meta.receivedTimeMs,
        receivedPacketIndex: meta.receivedPacketIndex,
      }),
      1,
      E,
    );
  } catch (e) {
    decoder.close();
    throw e;
  }
  const close = () =>
    (closing ??= (async () => (lastCloseResult = await inner.close()))());
  if (typeof port.write !== "function") {
    const closeResult = await close();
    throw Object.assign(new E("input"), { closeResult });
  }
  const observer = o.onPacket as OpenLifuOptions<C, P>["onPacket"];
  const observe = async (
    reading: OpenLifuReading<C>,
    context: Parameters<NonNullable<typeof observer>>[1],
  ) => {
    try {
      await observer?.(reading, context);
    } catch (cause) {
      throw new E("observer", reading.observation.packet.raw, { cause });
    }
  };
  const exclusive = async <T>(fn: () => Promise<T>): Promise<T> => {
    if (inner.closed) throw new E("closed");
    if (busy) throw new E("busy");
    busy = true;
    try {
      return await runByteSessionTask(inner, fn);
    } catch (e) {
      if (!(e instanceof OpenLifuQueryError && e.code === "device"))
        await close();
      throw e;
    } finally {
      busy = false;
    }
  };
  return Object.freeze({
    component,
    source,
    get closed() {
      return inner.closed;
    },
    api: Object.freeze({
      port: () => port,
      get lastCloseResult() {
        return lastCloseResult;
      },
    }),
    close,
    stats: () => ({ ...decoder.stats(), queries, unmatchedPackets }),
    read: () =>
      exclusive(async () => {
        const reading = await inner.read();
        await observe(reading, { disposition: "passive" });
        return reading;
      }),
    query<K extends OpenLifuQueryName<C>>(
      name: K,
      ...args: OpenLifuQueryArgs<C, K>
    ): Promise<OpenLifuReply<C, K>> {
      // Validate and snapshot the fixed request synchronously before claiming the reader or touching the port.
      const raw = encodeOpenLifuQuery(component, name, nextId, ...args),
        request = decodeOpenLifuPacket(raw),
        descriptor = queryDescriptor(component, name);
      return exclusive(async () => {
        const until = performance.now() + timeoutMs;
        nextId = nextId === 65534 ? 1 : nextId + 1;
        queries++;
        await runByteSessionIo(inner, () => port.write(Uint8Array.from(raw)));
        let unmatched = 0;
        for (;;) {
          if (performance.now() >= until) throw new E("deadline");
          const reading = await inner.read(),
            packet = reading.observation.packet;
          const terminal =
            packet.id === request.id &&
            [0xe3, 0xef, 0xe1].includes(packet.packetType);
          await observe(reading, {
            disposition: terminal ? "response" : "unmatched",
            request,
          });
          if (performance.now() >= until) throw new E("deadline");
          if (!terminal) {
            unmatchedPackets++;
            if (++unmatched > maxUnmatched) throw new E("capacity");
            continue;
          }
          if (packet.command !== request.command)
            throw new OpenLifuQueryError("correlation", request, reading);
          if (packet.packetType === 0xef || packet.packetType === 0xe1)
            throw new OpenLifuQueryError("device", request, reading);
          if (reading.observation.kind !== descriptor.kind)
            throw new OpenLifuQueryError("response", request, reading);
          return { ...reading, request } as OpenLifuReply<C, K>;
        }
      });
    },
  });
}
