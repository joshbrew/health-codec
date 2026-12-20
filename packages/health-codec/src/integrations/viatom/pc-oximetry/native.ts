import { createViatomQueue } from "../bounded-queue.js";
import { createViatomHeartbeat } from "../owned-heartbeat.js";
import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import {
  createPcOximetryDecoder,
  encodePcOximetryRequest,
  decodePcOximetryData,
  type PcOximetryRequest,
} from "./codec.js";
import type {
  PcOximetryOptions,
  PcOximetryConnection,
  PcOximetryFrame,
  PcOximetryReading,
  PcOximetryInfo,
  PcOximetryData,
  PcOximetryReply,
  PcOximetryConfiguration,
} from "./types.js";
const equal = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((v, i) => v === b[i]);
export function snapshotPcOximetry<
  P extends string,
  N extends string,
  F extends string,
>(
  input: PcOximetryOptions<P, N>,
  configuration: PcOximetryConfiguration<P, N, F>,
): PcOximetryOptions<P, N> {
  if (
    !input ||
    input.profile !== configuration.profile ||
    !Object.hasOwn(configuration.profiles, input.model) ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function")
  )
    throw new ViatomError("input");
  const profile = configuration.profiles[input.model],
    info = viatomBytes(
      input.expectedInfoPayload,
      profile.info === "f0" ? 3 : 2,
      253,
    );
  let serial: Uint8Array | undefined;
  if (profile.serial)
    serial = viatomBytes(input.expectedSerialPayload!, 2, 253);
  else if (input.expectedSerialPayload !== undefined)
    throw new ViatomError("input");
  if (
    input.streams !== undefined &&
    (!input.streams ||
      typeof input.streams !== "object" ||
      Array.isArray(input.streams) ||
      !Object.keys(input.streams).length ||
      Object.entries(input.streams).some(
        ([k, v]) =>
          !["parameters", "wave"].includes(k) || typeof v !== "boolean",
      ))
  )
    throw new ViatomError("input");
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  viatomBound(input.writePauseMs ?? 0, 0, 1000);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  if (input.heartbeatIntervalMs !== undefined)
    viatomBound(input.heartbeatIntervalMs, 1000, 60000);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload: info,
    expectedSerialPayload: serial,
    streams: input.streams ? { ...input.streams } : undefined,
  } as PcOximetryOptions<P, N>;
}
const operations: Record<number, PcOximetryRequest> = {
  0xf001: "info-f0",
  0xf002: "serial",
  0xf041: "branch",
  0x0f03: "info-0f",
  0x0f04: "parameters",
  0x0f05: "wave",
  0x0f00: "heartbeat",
};
/** INFO/serial-only setup by default;explicit stream controls follow identity checks. One bounded passive queue,
 * shared request ownership and clean lifecycle. Heartbeat timer is explicit opt-in;no native SDK or clock writes.
 */
export function createPcOximetry<
  P extends string,
  N extends string,
  F extends string,
>(
  input: PcOximetryOptions<P, N>,
  configuration: PcOximetryConfiguration<P, N, F>,
): PcOximetryConnection<P, N, F> {
  const o = snapshotPcOximetry(input, configuration),
    profile = configuration.profiles[o.model],
    decoder = createPcOximetryDecoder(configuration.family),
    max = o.maxBufferedFrames ?? 128,
    queue = createViatomQueue<PcOximetryReading<F>>(max),
    infoCommand = profile.info === "f0" ? 0xf001 : 0x0f03;
  let info: PcOximetryInfo | undefined,
    infoResponse: PcOximetryFrame<F> | undefined,
    serialResponse: PcOximetryFrame<F> | null = null,
    index = 0,
    received = 0,
    delivered = 0,
    waves = 0,
    closing: ReturnType<PcOximetryConnection<P, N, F>["close"]> | undefined;
  const pin = (frame: PcOximetryFrame<F>) => {
    const data = decodePcOximetryData(frame, configuration.family);
    if (data.kind === "info") {
      if (
        data.format !== profile.info ||
        !equal(data.raw, o.expectedInfoPayload)
      )
        throw new ViatomError("ownership");
      info = data;
      infoResponse = frame;
    } else if (data.kind === "serial") {
      if (!profile.serial || !equal(data.raw, o.expectedSerialPayload!))
        throw new ViatomError("ownership");
      serialResponse = frame;
    } else throw new ViatomError("format");
    return { data: structuredClone(data), frame: structuredClone(frame) };
  };
  const session = createViatomCommandSession<PcOximetryFrame<F>>({
    ...o,
    protocol: profile.gatt,
    decoder,
    matches: () => true,
    validate: (frame) => {
      decodePcOximetryData(frame, configuration.family);
    },
    rejectPartialWithoutRequest: false,
    encode: (command, _sequence, body) => {
      const op = operations[command];
      if (!op) throw new ViatomError("input");
      return encodePcOximetryRequest(
        op,
        command === 0x0f00
          ? body[0]
          : command === 0x0f04 || command === 0x0f05
            ? !!body[0]
            : undefined,
      );
    },
    onUnsolicited: (frame) => {
      // Duplicate INFO/serial/branch/control replies never masquerade as passive sensor packets.
      if (
        [0xf001, 0xf002, 0xf041, 0x0f03, 0x0f04, 0x0f05].includes(frame.command)
      )
        return false;
      if (frame.command === 0xf0ff) throw new ViatomError("unsupported");
      const data = decodePcOximetryData(frame, configuration.family);
      if (queue.size >= max) throw new ViatomError("capacity");
      const entry: PcOximetryReading<F> = {
        kind: `${configuration.family}-data`,
        source: o.source,
        index: index++,
        data,
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
        clockBasis: "host-receipt",
        ...(data.kind === "wave" ? { waveStartIndex: waves } : {}),
      };
      if (data.kind === "wave") waves += data.samples.length;
      queue.push(entry);
      received++;
      return true;
    },
    initialize: async (exchange) => {
      if (profile.serial) pin(await exchange(0xf002));
      pin(await exchange(infoCommand));
      if (o.streams?.parameters !== undefined)
        await exchange(0x0f04, Uint8Array.of(o.streams.parameters ? 1 : 0));
      if (o.streams?.wave !== undefined)
        await exchange(0x0f05, Uint8Array.of(o.streams.wave ? 1 : 0));
    },
  });
  async function reply<K extends PcOximetryData["kind"]>(
    command: number,
    kind: K,
    body?: Uint8Array,
  ): Promise<PcOximetryReply<Extract<PcOximetryData, { kind: K }>, F>> {
    const frame = await session.exchange(command, body),
      data = decodePcOximetryData(frame, configuration.family);
    if (data.kind !== kind) throw new ViatomError("format");
    return { data: data as Extract<PcOximetryData, { kind: K }>, frame };
  }
  const heartbeat = createViatomHeartbeat({
    ready: session.ready,
    signal: session.signal,
    intervalMs: o.heartbeatIntervalMs,
    closed: () => session.closed,
    run: () =>
      session.operation(() => reply(0x0f00, "heartbeat", Uint8Array.of(5))),
    fail: session.fail,
  });
  return Object.freeze<PcOximetryConnection<P, N, F>>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info) throw new ViatomError("closed");
      return {
        profile: o.profile,
        model: o.model,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse!),
        serialResponse: structuredClone(serialResponse),
        identity: profile.serial
          ? "selected-link-info-and-serial"
          : "selected-link-and-info",
        requestedStreams: o.streams ? { ...o.streams } : undefined,
        automaticPolling: false,
        automaticHeartbeat: o.heartbeatIntervalMs !== undefined,
        continuity: "not-established",
      };
    },
    getInfo: () =>
      session.operation(
        async () =>
          pin(await session.exchange(infoCommand)) as PcOximetryReply<
            PcOximetryInfo,
            F
          >,
      ),
    getSerial() {
      if (!profile.serial)
        return Promise.reject(new ViatomError("unsupported"));
      return session.operation(
        async () =>
          pin(await session.exchange(0xf002)) as PcOximetryReply<
            Extract<PcOximetryData, { kind: "serial" }>,
            F
          >,
      );
    },
    getBranch: () => session.operation(() => reply(0xf041, "branch")),
    setStreaming(stream, enabled) {
      if (
        !["parameters", "wave"].includes(stream) ||
        typeof enabled !== "boolean"
      )
        return Promise.reject(new ViatomError("input"));
      return session.operation(() =>
        reply(
          stream === "parameters" ? 0x0f04 : 0x0f05,
          "stream-ack",
          Uint8Array.of(enabled ? 1 : 0),
        ),
      );
    },
    heartbeat(intervalByte = 5) {
      const value = viatomBound(intervalByte, 0, 255);
      return session.operation(() =>
        reply(0x0f00, "heartbeat", Uint8Array.of(value)),
      );
    },
    async read() {
      await session.ready;
      session.check();
      const r = queue.shift();
      if (r) delivered++;
      return r ?? null;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      pendingBytes: decoder.bufferedBytes,
      retainedWaveSamples: waves,
      ...heartbeat.stats(),
    }),
    close() {
      if (closing) return closing;
      heartbeat.close();
      const discardedFrames = queue.clear(),
        partialBytes = decoder.bufferedBytes;
      return (closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false as const,
        discardedFrames,
        partialBytes,
      })));
    },
  });
}
