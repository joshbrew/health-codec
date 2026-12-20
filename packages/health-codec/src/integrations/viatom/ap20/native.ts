import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";

import {
  createViatomAp20Decoder,
  encodeViatomAp20Request,
  decodeViatomAp20Info,
  decodeViatomAp20Data,
  type ViatomAp20Request,
} from "./codec.js";
import type {
  ViatomAp20Options,
  ViatomAp20Connection,
  ViatomAp20Frame,
  ViatomAp20Reading,
  ViatomAp20Data,
  ViatomAp20Info,
  ViatomAp20Reply,
} from "./types.js";
/** AP20 duplex characteristic;not the FFF transport used by SP20/PC models. */
export const viatomAp20Gatt = Object.freeze({
  service: "0000ffb0-0000-1000-8000-00805f9b34fb",
  command: "0000ffb2-0000-1000-8000-00805f9b34fb",
  response: "0000ffb2-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536,
});
/** Explicit SDK model selections,not discovery aliases or physical acceptance. */
export const viatomAp20Profiles = Object.freeze({
  "AP-20": Object.freeze({ sdkModelId: 41, gatt: viatomAp20Gatt }),
  "AP-20-WPS": Object.freeze({ sdkModelId: 100, gatt: viatomAp20Gatt }),
} as const);
const feeds = {
  oxygenParameters: 0x0f04,
  oxygenWave: 0x0f05,
  breathParameters: 0x2d04,
  breathWave: 0x2d03,
} as const;
export function snapshotAp20(input: ViatomAp20Options): ViatomAp20Options {
  if (
    !input ||
    input.profile !== "ap20-sdk139" ||
    !Object.hasOwn(viatomAp20Profiles, input.model) ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function")
  )
    throw new ViatomError("input");
  const expectedInfoPayload = viatomBytes(input.expectedInfoPayload, 3, 253),
    expectedSerialPayload = viatomBytes(input.expectedSerialPayload, 1, 253);
  decodeViatomAp20Info(expectedInfoPayload);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  viatomBound(input.writePauseMs ?? 0, 0, 1000);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  if (
    input.streams !== undefined &&
    (!input.streams ||
      typeof input.streams !== "object" ||
      Array.isArray(input.streams) ||
      !Object.keys(input.streams).length ||
      Object.entries(input.streams).some(
        ([k, v]) => !Object.hasOwn(feeds, k) || typeof v !== "boolean",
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
/** Selected plaintext AP20 data session. Serial+INFO-only default setup,no SDK clock/auth/config/measurement writes.
 * Reuses canonical command/lease/GATT/ring/frame primitives;model-specific payloads and query semantics stay local.
 */
export function createViatomAp20(
  input: ViatomAp20Options,
): ViatomAp20Connection {
  const o = snapshotAp20(input),
    decoder = createViatomAp20Decoder(),
    capacity = o.maxBufferedFrames ?? 128,
    budget = o.maxBufferedBytes ?? 1048576,
    queue = createViatomQueue<{ reading: ViatomAp20Reading; charge: number }>(
      capacity,
    );
  let info: ViatomAp20Info | undefined,
    infoResponse: ViatomAp20Frame | undefined,
    serialResponse: ViatomAp20Frame | undefined,
    received = 0,
    delivered = 0,
    waves = 0,
    breathWaves = 0,
    queuedBytes = 0,
    discardedFrames = 0,
    closing: ReturnType<ViatomAp20Connection["close"]> | undefined;
  const pin = (frame: ViatomAp20Frame) => {
    const data = decodeViatomAp20Data(frame),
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
  const operations: Record<number, ViatomAp20Request> = {
    0xf001: "info",
    0xf002: "serial",
    0xf003: "battery",
    0x0f11: "config",
    0x0f04: "oxygenParameters",
    0x0f05: "oxygenWave",
    0x2d03: "breathWave",
    0x2d04: "breathParameters",
    0xf004: "config",
  };
  const session = createViatomCommandSession<ViatomAp20Frame>({
    ...o,
    protocol: viatomAp20Profiles[o.model].gatt,
    decoder,
    matches: () => true,
    validate: (frame) => {
      decodeViatomAp20Data(frame);
    },
    rejectPartialWithoutRequest: false,
    encode: (command, _seq, body) => {
      const op = operations[command];
      if (!op) throw new ViatomError("input");
      return encodeViatomAp20Request(
        op,
        op === "config"
          ? command === 0xf004
            ? 0
            : body[0]
          : Object.hasOwn(feeds, op)
            ? !!body[0]
            : undefined,
      );
    },
    onUnsolicited: (frame) => {
      if (frame.typeRaw === 255 || frame.command === 0xf0ff)
        throw new ViatomError("unsupported");
      if (
        [
          0xf001, 0xf002, 0xf003, 0xf004, 0xf005, 0x0f11, 0x0f12, 0x0f07,
          0x0f04, 0x0f05, 0x2d03, 0x2d04,
        ].includes(frame.command)
      )
        return false;
      const data = decodeViatomAp20Data(frame);
      // All retained typed-array buffers,including copies/projections/extensions. Object slots have a separate count bound.
      const extra =
        data.kind === "wave"
          ? 20 + data.extensions.length
          : data.kind === "breath-wave"
            ? 4 + data.extensions.length
            : data.kind === "breath-parameters"
              ? data.extensions.length
              : 0;
      const charge =
        frame.raw.length + frame.payload.length + data.raw.length + extra;
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({
        charge,
        reading: {
          kind: "ap20-data",
          source: o.source,
          index: received,
          data,
          frame,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
          clockBasis: "host-receipt",
          ...(data.kind === "wave" ? { waveStartIndex: waves } : {}),
          ...(data.kind === "breath-wave"
            ? { breathWaveStartIndex: breathWaves }
            : {}),
        },
      });
      queuedBytes += charge;
      received++;
      if (data.kind === "wave") waves += data.samples.length;
      if (data.kind === "breath-wave") breathWaves++;
      return true;
    },
    initialize: async (exchange) => {
      pin(await exchange(0xf002));
      pin(await exchange(0xf001));
      for (const stream of Object.keys(feeds) as (keyof typeof feeds)[])
        if (o.streams?.[stream] !== undefined)
          await exchange(
            feeds[stream],
            Uint8Array.of(o.streams[stream] ? 1 : 0),
          );
    },
  });
  const clear = () => {
    discardedFrames += queue.clear();
    queuedBytes = 0;
  };
  session.signal.addEventListener("abort", clear, { once: true });
  async function query<K extends ViatomAp20Data["kind"]>(
    command: number,
    kind: K,
    body?: Uint8Array,
  ): Promise<ViatomAp20Reply<Extract<ViatomAp20Data, { kind: K }>>> {
    const frame = await session.exchange(command, body),
      data = decodeViatomAp20Data(frame);
    if (data.kind !== kind) throw new ViatomError("format");
    return { data: data as Extract<ViatomAp20Data, { kind: K }>, frame };
  }
  return Object.freeze<ViatomAp20Connection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info || !serialResponse) throw new ViatomError("closed");
      return {
        profile: o.profile,
        model: o.model,
        sdkModelId: viatomAp20Profiles[o.model].sdkModelId,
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
          ) as ViatomAp20Reply<ViatomAp20Info>,
      ),
    getSerial: () =>
      session.operation(
        async () =>
          pin(await session.exchange(0xf002)) as ViatomAp20Reply<
            Extract<ViatomAp20Data, { kind: "serial" }>
          >,
      ),
    getBattery: () => session.operation(() => query(0xf003, "battery")),
    getConfig(type) {
      if (![0, 1, 2, 3, 4].includes(type))
        return Promise.reject(new ViatomError("input"));
      return session.operation(async () => {
        const r = await query(
          type === 0 ? 0xf004 : 0x0f11,
          "config",
          Uint8Array.of(type),
        );
        if (r.data.typeRaw !== type) throw new ViatomError("ownership");
        return r;
      });
    },
    setStreaming(stream, enabled) {
      if (!Object.hasOwn(feeds, stream) || typeof enabled !== "boolean")
        return Promise.reject(new ViatomError("input"));
      return session.operation(() =>
        query(feeds[stream], "stream-ack", Uint8Array.of(enabled ? 1 : 0)),
      );
    },
    async read() {
      await session.ready;
      session.check();
      const r = queue.shift();
      if (r) {
        delivered++;
        queuedBytes -= r.charge;
      }
      return r?.reading ?? null;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      retainedWaveSamples: waves,
      retainedBreathWaveSamples: breathWaves,
      queuedBytes,
      discardedFrames,
      pendingBytes: decoder.bufferedBytes,
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return (closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false,
        discardedFrames,
        partialBytes,
      })));
    },
  });
}
