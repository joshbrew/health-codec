import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import { pcOximetryFffGatt } from "../pc-oximetry/gatt.js";
import {
  createViatomSp20Decoder,
  encodeViatomSp20Request,
  decodeViatomSp20Info,
  decodeViatomSp20Data,
  type ViatomSp20Request,
} from "./codec.js";
import type {
  ViatomSp20Options,
  ViatomSp20Connection,
  ViatomSp20Frame,
  ViatomSp20Reading,
  ViatomSp20Data,
  ViatomSp20Info,
  ViatomSp20Reply,
} from "./types.js";
/** Explicit model registry selections,not device-reported identity or marketing-name aliases. */
export const viatomSp20Profiles = Object.freeze({
  "SP-20": Object.freeze({ sdkModelId: 51, gatt: pcOximetryFffGatt }),
  "SP-20-BLE": Object.freeze({ sdkModelId: 93, gatt: pcOximetryFffGatt }),
  "SP-20-WPS": Object.freeze({ sdkModelId: 99, gatt: pcOximetryFffGatt }),
} as const);
export function snapshotSp20(input: ViatomSp20Options): ViatomSp20Options {
  if (
    !input ||
    input.profile !== "sp20-sdk139" ||
    !Object.hasOwn(viatomSp20Profiles, input.model) ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function")
  )
    throw new ViatomError("input");
  const expectedInfoPayload = viatomBytes(input.expectedInfoPayload, 3, 253),
    expectedSerialPayload = viatomBytes(input.expectedSerialPayload, 1, 253);
  decodeViatomSp20Info(expectedInfoPayload);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  viatomBound(input.writePauseMs ?? 0, 0, 1000);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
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
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload,
    expectedSerialPayload,
    streams: input.streams ? { ...input.streams } : undefined,
  };
}
/** Selected plaintext SP20 data session. Serial+INFO-only default setup,no SDK clock/auth/config/measurement writes.
 * Reuses canonical command/lease/GATT/ring/frame primitives;model-specific payloads and query semantics stay local.
 */
export function createViatomSp20(
  input: ViatomSp20Options,
): ViatomSp20Connection {
  const o = snapshotSp20(input),
    decoder = createViatomSp20Decoder(),
    queue = createViatomQueue<ViatomSp20Reading>(o.maxBufferedFrames ?? 128);
  let info: ViatomSp20Info | undefined,
    infoResponse: ViatomSp20Frame | undefined,
    serialResponse: ViatomSp20Frame | undefined,
    received = 0,
    delivered = 0,
    waves = 0,
    closing: ReturnType<ViatomSp20Connection["close"]> | undefined;
  const pin = (frame: ViatomSp20Frame) => {
    const data = decodeViatomSp20Data(frame),
      expected =
        data.kind === "info"
          ? o.expectedInfoPayload
          : data.kind === "serial"
            ? o.expectedSerialPayload
            : null;
    if (
      !expected ||
      frame.payload.length !== expected.length ||
      frame.payload.some((b, i) => b !== expected[i])
    )
      throw new ViatomError("ownership");
    if (data.kind === "info") {
      info = data;
      infoResponse = frame;
    } else serialResponse = frame;
    return { data: structuredClone(data), frame: structuredClone(frame) };
  };
  const operations: Record<number, ViatomSp20Request> = {
    0xf001: "info",
    0xf002: "serial",
    0xf003: "battery",
    0x0f11: "config",
    0x0f04: "parameters",
    0x0f05: "wave",
  };
  const session = createViatomCommandSession<ViatomSp20Frame>({
    ...o,
    protocol: viatomSp20Profiles[o.model].gatt,
    decoder,
    matches: () => true,
    validate: (frame) => {
      decodeViatomSp20Data(frame);
    },
    rejectPartialWithoutRequest: false,
    encode: (command, _seq, body) => {
      const op = operations[command];
      if (!op) throw new ViatomError("input");
      return encodeViatomSp20Request(
        op,
        op === "config"
          ? body[0]
          : op === "parameters" || op === "wave"
            ? !!body[0]
            : undefined,
      );
    },
    onUnsolicited: (frame) => {
      if (frame.typeRaw === 255 || frame.command === 0xf0ff)
        throw new ViatomError("unsupported");
      if (
        [
          0xf001, 0xf002, 0xf003, 0x0f11, 0x0f12, 0x0f07, 0x0f04, 0x0f05,
        ].includes(frame.command)
      )
        return false;
      const data = decodeViatomSp20Data(frame),
        start = waves;
      queue.push({
        kind: "sp20-data",
        source: o.source,
        index: received,
        data,
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
        clockBasis: "host-receipt",
        ...(data.kind === "wave" ? { waveStartIndex: start } : {}),
      });
      received++;
      if (data.kind === "wave") waves += data.samples.length;
      return true;
    },
    initialize: async (exchange) => {
      pin(await exchange(0xf002));
      pin(await exchange(0xf001));
      for (const stream of ["parameters", "wave"] as const)
        if (o.streams?.[stream] !== undefined)
          await exchange(
            stream === "parameters" ? 0x0f04 : 0x0f05,
            Uint8Array.of(o.streams[stream] ? 1 : 0),
          );
    },
  });
  async function query<K extends ViatomSp20Data["kind"]>(
    command: number,
    kind: K,
    body?: Uint8Array,
  ): Promise<ViatomSp20Reply<Extract<ViatomSp20Data, { kind: K }>>> {
    const frame = await session.exchange(command, body),
      data = decodeViatomSp20Data(frame);
    if (data.kind !== kind) throw new ViatomError("format");
    return { data: data as Extract<ViatomSp20Data, { kind: K }>, frame };
  }
  return Object.freeze<ViatomSp20Connection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info || !serialResponse) throw new ViatomError("closed");
      return {
        profile: o.profile,
        model: o.model,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse!),
        serialResponse: structuredClone(serialResponse),
        identity: "selected-link-info-and-serial",
        requestedStreams: o.streams ? { ...o.streams } : undefined,
        automaticPolling: false,
        automaticClockSync: false,
        continuity: "not-established",
      };
    },
    getInfo: () =>
      session.operation(
        async () =>
          pin(
            await session.exchange(0xf001),
          ) as ViatomSp20Reply<ViatomSp20Info>,
      ),
    getSerial: () =>
      session.operation(
        async () =>
          pin(await session.exchange(0xf002)) as ViatomSp20Reply<
            Extract<ViatomSp20Data, { kind: "serial" }>
          >,
      ),
    getBattery: () => session.operation(() => query(0xf003, "battery")),
    getConfig(type) {
      if (![2, 3, 4].includes(type))
        return Promise.reject(new ViatomError("input"));
      return session.operation(async () => {
        const r = await query(0x0f11, "config", Uint8Array.of(type));
        if (r.data.typeRaw !== type) throw new ViatomError("ownership");
        return r;
      });
    },
    setStreaming(stream, enabled) {
      if (
        !["parameters", "wave"].includes(stream) ||
        typeof enabled !== "boolean"
      )
        return Promise.reject(new ViatomError("input"));
      return session.operation(() =>
        query(
          stream === "parameters" ? 0x0f04 : 0x0f05,
          "stream-ack",
          Uint8Array.of(enabled ? 1 : 0),
        ),
      );
    },
    async read() {
      await session.ready;
      session.check();
      const r = queue.shift();
      if (r) delivered++;
      return r;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      retainedWaveSamples: waves,
      pendingBytes: decoder.bufferedBytes,
    }),
    close() {
      if (closing) return closing;
      const discardedFrames = queue.clear(),
        partialBytes = decoder.bufferedBytes;
      return (closing = session
        .close()
        .then((r) => ({
          ...r,
          nativeAcquisitionStopped: false,
          discardedFrames,
          partialBytes,
        })));
    },
  });
}
