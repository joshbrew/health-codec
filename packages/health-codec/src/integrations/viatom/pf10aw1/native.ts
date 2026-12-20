import { createSource } from "../../../core/index.js";
import { ViatomError, viatomGatt } from "../types.js";
import { viatomBound, viatomBytes, decodeViatomBattery } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import { createViatomFileTransfer } from "../file-transfer.js";
import {
  createViatomPf10Aw1Decoder,
  encodeViatomPf10Aw1Request,
  decodeViatomPf10Aw1Info,
  decodeViatomPf10Aw1Config,
  decodeViatomPf10Aw1Live,
  decodeViatomPf10Aw1FileList,
  type ViatomPf10Aw1Command,
} from "./codec.js";
import type {
  ViatomPf10Aw1Options,
  ViatomPf10Aw1Connection,
  ViatomPf10Aw1Frame,
  ViatomPf10Aw1Info,
  ViatomPf10Aw1Reading,
} from "./types.js";
/** Independently reviewed E8FB selection,reusing the canonical immutable service constants. */
export const viatomPf10Aw1Gatt = viatomGatt.oxy2;
/** SDK registry IDs,not reported device identity or advertising-name aliases. */
export const viatomPf10Aw1Profiles = Object.freeze({
  "PF-10AW-1": 123,
  "PF-10BWS": 126,
  "SA10AW-PU": 133,
  "PF10BW-VE": 134,
  "PF10AW-ME": 181,
} as const);
export function snapshotPf10Aw1(
  input: ViatomPf10Aw1Options,
): ViatomPf10Aw1Options {
  if (
    !input ||
    input.profile !== "pf10aw1-sdk139" ||
    !Object.hasOwn(viatomPf10Aw1Profiles, input.model) ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function") ||
    !["echo-request", "preserve"].includes(input.responseCounter)
  )
    throw new ViatomError("input");
  const max = viatomBound(input.maxPayloadBytes ?? 8192, 38, 65535),
    expectedInfoPayload = viatomBytes(
      input.expectedInfoPayload,
      38,
      Math.min(max, 8192),
    );
  decodeViatomPf10Aw1Info(expectedInfoPayload);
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
    streams: input.streams ? { ...input.streams } : undefined,
  };
}
/** Selected data-access session:INFO-only setup,explicit optional feeds,passive bounded live queue and finite F2/F3/F4 files.
 * No automatic clock sync,config/measurement/reset/factory writes,SDK install,heartbeat or polling timer.
 */
export function createViatomPf10Aw1(
  input: ViatomPf10Aw1Options,
): ViatomPf10Aw1Connection {
  const o = snapshotPf10Aw1(input),
    decoder = createViatomPf10Aw1Decoder(o.maxPayloadBytes),
    queue = createViatomQueue<ViatomPf10Aw1Reading>(o.maxBufferedFrames ?? 128);
  let info: ViatomPf10Aw1Info | undefined,
    infoResponse: ViatomPf10Aw1Frame | undefined,
    received = 0,
    delivered = 0,
    waves = 0,
    closing: ReturnType<ViatomPf10Aw1Connection["close"]> | undefined;
  const pin = (frame: ViatomPf10Aw1Frame) => {
    if (
      frame.payload.length !== o.expectedInfoPayload.length ||
      frame.payload.some((b, i) => b !== o.expectedInfoPayload[i])
    )
      throw new ViatomError("ownership");
    info = decodeViatomPf10Aw1Info(frame.payload);
    infoResponse = frame;
    return { data: structuredClone(info), frame: structuredClone(frame) };
  };
  const session = createViatomCommandSession<ViatomPf10Aw1Frame>({
    ...o,
    protocol: viatomPf10Aw1Gatt,
    decoder,
    encode: (command, sequence, body) =>
      encodeViatomPf10Aw1Request(
        command as ViatomPf10Aw1Command,
        sequence,
        body,
      ),
    matches: (f, seq) => o.responseCounter === "preserve" || f.sequence === seq,
    validate: (f) => {
      if (f.status !== 1) throw new ViatomError("device", f.status);
    },
    rejectPartialWithoutRequest: false,
    onUnsolicited: (frame) => {
      if (![4, 5, 6].includes(frame.command)) return false;
      const data = decodeViatomPf10Aw1Live(
          frame.command as 4 | 5 | 6,
          frame.payload,
        ),
        start = waves;
      queue.push({
        kind: "pf10aw1-live",
        source: o.source,
        index: received,
        data,
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
        clockBasis: "host-receipt",
        ...(data.kind === "wave" ? { waveStartIndex: start } : {}),
      });
      received++;
      if (data.kind === "wave") waves += data.sourceSamples.length;
      return true;
    },
    initialize: async (exchange) => {
      pin(await exchange(225));
      for (const stream of ["parameters", "wave"] as const)
        if (o.streams?.[stream] !== undefined)
          await exchange(
            stream === "parameters" ? 2 : 3,
            Uint8Array.of(o.streams[stream] ? 1 : 0),
          );
    },
  });
  const transfer = createViatomFileTransfer(session, o.source, "pf10aw1", {
    sizeReplyBytes: 4,
  });
  return Object.freeze<ViatomPf10Aw1Connection>({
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
        identity: "selected-link-and-full-info",
        responseCounter: o.responseCounter,
        responseStatus: 1,
        pushStatusPolicy: "preserve-native",
        requestedStreams: o.streams ? { ...o.streams } : undefined,
        automaticPolling: false,
        automaticClockSync: false,
        continuity: "not-established",
      };
    },
    getInfo: () =>
      session.operation(async () => pin(await session.exchange(225))),
    getBattery: () =>
      session.operation(async () => {
        const frame = await session.exchange(228);
        return { data: decodeViatomBattery(frame.payload), frame };
      }),
    getConfig: () =>
      session.operation(async () => {
        const frame = await session.exchange(0);
        return { data: decodeViatomPf10Aw1Config(frame.payload), frame };
      }),
    listFiles: () =>
      session.operation(async () => {
        const frame = await session.exchange(241);
        return { data: decodeViatomPf10Aw1FileList(frame.payload), frame };
      }),
    readFile: (name, options) => transfer.readFile(name, options),
    setStreaming: (stream, enabled) => {
      if (
        !["parameters", "wave"].includes(stream) ||
        typeof enabled !== "boolean"
      )
        return Promise.reject(new ViatomError("input"));
      return session.operation(async () => {
        const frame = await session.exchange(
          stream === "parameters" ? 2 : 3,
          Uint8Array.of(enabled ? 1 : 0),
        );
        return { data: { stream, enabled, raw: frame.payload.slice() }, frame };
      });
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
      receivedPushFrames: received,
      deliveredPushFrames: delivered,
      retainedWaveSamples: waves,
      pendingBytes: decoder.bufferedBytes,
    }),
    close() {
      if (closing) return closing;
      const discardedFrames = queue.clear(),
        partialBytes = decoder.bufferedBytes;
      return (closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false,
        fileReadClosed: transfer.fileReadClosed(),
        discardedFrames,
        partialBytes,
      })));
    },
  });
}
