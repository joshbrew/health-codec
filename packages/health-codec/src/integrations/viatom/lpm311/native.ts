import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import {
  createViatomLpm311Decoder,
  decodeViatomLpm311Data,
  encodeViatomLpm311DataRequest,
} from "./codec.js";
import type {
  ViatomLpm311Options,
  ViatomLpm311Connection,
  ViatomLpm311Frame,
  ViatomLpm311Reading,
  ViatomLpm311RequestReceipt,
} from "./types.js";
export const viatomLpm311Gatt = Object.freeze({
  service: "0000ffe0-0000-1000-8000-00805f9b34fb",
  command: "0000ffe1-0000-1000-8000-00805f9b34fb",
  response: "0000ffe1-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536,
});
export function snapshotLpm311(
  input: ViatomLpm311Options,
): ViatomLpm311Options {
  if (
    !input ||
    input.profile !== "lpm311-sdk139" ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function") ||
    (input.startup !== undefined &&
      !["passive", "request-data"].includes(input.startup)) ||
    [
      "expectedSerial",
      "expectedSerialBytes",
      "expectedInfoPayload",
      "setTime",
      "pollIntervalMs",
      "model",
      "sampleRateHz",
      "recordCount",
    ].some((k) => Object.hasOwn(input, k))
  )
    throw new ViatomError("input");
  viatomBound(input.requestDelayMs ?? 1000, 0, 30000);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
  };
}
/** Native lipids/reported-vs-SDK calculations,one owned FIFO and explicit no-ACK source data request. */
export function createViatomLpm311(
  input: ViatomLpm311Options,
): ViatomLpm311Connection {
  const o = snapshotLpm311(input),
    delay = o.requestDelayMs ?? 1000,
    capacity = o.maxBufferedFrames ?? 128,
    budget = o.maxBufferedBytes ?? 1048576,
    decoder = createViatomLpm311Decoder(),
    queue = createViatomQueue<{ reading: ViatomLpm311Reading; charge: number }>(
      capacity,
    );
  let received = 0,
    delivered = 0,
    discarded = 0,
    queuedBytes = 0,
    closing: ReturnType<ViatomLpm311Connection["close"]> | undefined;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const session = createViatomCommandSession<ViatomLpm311Frame>({
    ...o,
    protocol: viatomLpm311Gatt,
    decoder,
    rejectPartialWithoutRequest: false,
    encode: (command) => {
      if (command !== 0) throw new ViatomError("unsupported");
      return encodeViatomLpm311DataRequest();
    },
    matches: () => false,
    validate: () => {},
    initialize: async () => {},
    onUnsolicited: (frame) => {
      const data = decodeViatomLpm311Data(frame),
        strings = [
          ...Object.values(data.dateText),
          data.unitText,
          ...Object.values(data.reported).map((a) => a.hex),
          data.user ?? "",
          data.sdk.user,
        ],
        charge =
          frame.raw.byteLength +
          frame.payload.byteLength +
          data.raw.byteLength +
          data.userRaw.byteLength +
          strings.reduce((sum, s) => sum + s.length * 2, 0);
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({
        charge,
        reading: {
          kind: "lpm311-data",
          source: o.source,
          index: received++,
          data,
          frame,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
          clockBasis: "host-receipt",
        },
      });
      queuedBytes += charge;
      return true;
    },
  });
  session.signal.addEventListener("abort", clear, { once: true });
  const request = () =>
    session.operation(async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await session.bounded(
          () =>
            new Promise<void>((resolve) => {
              timer = setTimeout(resolve, delay);
            }),
        );
        session.check();
        const sent = await session.send(0);
        return {
          raw: sent.raw,
          command: "connect",
          requestDelayMs: delay,
          acknowledgement: "not-provided",
          acquisitionComplete: false,
        } as const satisfies ViatomLpm311RequestReceipt;
      } finally {
        clearTimeout(timer);
      }
    });
  const ready = session.ready.then(async () => {
    if (o.startup === "request-data") await request();
  });
  void ready.catch(session.fail);
  const take = () => {
    const r = queue.shift();
    if (!r) return null;
    queuedBytes -= r.charge;
    delivered++;
    return r.reading;
  };
  return Object.freeze<ViatomLpm311Connection>({
    ready,
    get closed() {
      return session.closed;
    },
    async requestData() {
      await ready;
      return request();
    },
    async read() {
      await ready;
      session.check();
      return take();
    },
    async readBatch(limit = 64) {
      const count = viatomBound(limit, 1, 256);
      await ready;
      session.check();
      const out: ViatomLpm311Reading[] = [];
      while (out.length < count) {
        const r = take();
        if (!r) break;
        out.push(r);
      }
      return out;
    },
    metadata: () => ({
      profile: o.profile,
      model: "LPM311",
      sdkModelId: 78,
      deviceId: o.expectedDeviceId,
      identity: "selected-link-no-native-identity",
      integrity: "size-only-no-header-or-checksum",
      startup: o.startup ?? "passive",
      requestDelayMs: delay,
      automaticPolling: false,
      automaticClockSync: false,
      transferCompletion: "not-established",
      maxBufferedFrames: capacity,
      maxBufferedBytes: budget,
    }),
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      queuedBytes,
      pendingBytes: decoder.bufferedBytes,
      receivedRecords: received,
      deliveredRecords: delivered,
      discardedRecords: discarded,
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return (closing = session
        .close()
        .then((r) => ({
          ...r,
          discardedRecords: discarded,
          partialBytes,
          nativeAcquisitionStopped: false as const,
        })));
    },
  });
}
