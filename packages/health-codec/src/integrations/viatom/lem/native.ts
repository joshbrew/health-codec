import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import {
  createViatomLemDecoder,
  encodeViatomLemQuery,
  decodeViatomLemData,
} from "./codec.js";
import type {
  ViatomLemOptions,
  ViatomLemConnection,
  ViatomLemFrame,
  ViatomLemReading,
  ViatomLemInfo,
  ViatomLemBattery,
} from "./types.js";
export const viatomLemGatt = Object.freeze({
  service: "0000ffb0-0000-1000-8000-00805f9b34fb",
  command: "0000ffb1-0000-1000-8000-00805f9b34fb",
  response: "0000ffb2-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536,
});
export function snapshotLem(input: ViatomLemOptions): ViatomLemOptions {
  if (
    !input ||
    input.profile !== "lem1-sdk139-readonly" ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function") ||
    [
      "startup",
      "expectedSerial",
      "expectedSerialBytes",
      "expectedInfoPayload",
      "setTime",
      "pollIntervalMs",
      "model",
      "sampleRateHz",
      "heatMode",
      "massageMode",
      "massageLevel",
      "massageTime",
    ].some((k) => Object.hasOwn(input, k))
  )
    throw new ViatomError("input");
  viatomBound(input.maxFrameBytes ?? 264, 9, 264);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
  };
}
/** Passive setup and two explicit readonly queries; native actuation/setters are deliberately absent. */
export function createViatomLem(input: ViatomLemOptions): ViatomLemConnection {
  const o = snapshotLem(input),
    max = o.maxFrameBytes ?? 264,
    capacity = o.maxBufferedFrames ?? 128,
    budget = o.maxBufferedBytes ?? 1048576,
    decoder = createViatomLemDecoder(max),
    queue = createViatomQueue<{ reading: ViatomLemReading; charge: number }>(
      capacity,
    );
  let received = 0,
    delivered = 0,
    discarded = 0,
    queuedBytes = 0,
    closing: ReturnType<ViatomLemConnection["close"]> | undefined;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const reading = (frame: ViatomLemFrame): ViatomLemReading => ({
    kind: "lem1-data",
    source: o.source,
    index: received++,
    data: decodeViatomLemData(frame),
    frame,
    clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
    clockBasis: "host-receipt",
  });
  const session = createViatomCommandSession<ViatomLemFrame>({
    ...o,
    protocol: viatomLemGatt,
    decoder,
    rejectPartialWithoutRequest: false,
    encode: (command) =>
      encodeViatomLemQuery(
        command === 129
          ? "info"
          : command === 2
            ? "battery"
            : (() => {
                throw new ViatomError("unsupported");
              })(),
      ),
    matches: () => true,
    validate: (frame) => {
      if (
        (frame.command === 129 && frame.payload.length < 6) ||
        (frame.command === 2 && !frame.payload.length)
      )
        throw new ViatomError("format");
    },
    initialize: async () => {},
    onUnsolicited: (frame) => {
      const r = reading(frame),
        d = r.data,
        charge =
          frame.raw.byteLength +
          frame.payload.byteLength +
          frame.headerReservedRaw.byteLength +
          frame.trailerRaw.byteLength +
          d.raw.byteLength +
          ("extensions" in d ? d.extensions.byteLength : 0);
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({ reading: r, charge });
      queuedBytes += charge;
      return true;
    },
  });
  session.signal.addEventListener("abort", clear, { once: true });
  const take = () => {
    const r = queue.shift();
    if (!r) return null;
    queuedBytes -= r.charge;
    delivered++;
    return r.reading;
  };
  return Object.freeze<ViatomLemConnection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    getInfo: () =>
      session.operation(async () => {
        const r = reading(await session.exchange(129));
        if (r.data.kind !== "info") throw new ViatomError("format");
        delivered++;
        return r as ViatomLemReading<ViatomLemInfo>;
      }),
    getBattery: () =>
      session.operation(async () => {
        const r = reading(await session.exchange(2));
        if (r.data.kind !== "battery") throw new ViatomError("format");
        delivered++;
        return r as ViatomLemReading<ViatomLemBattery>;
      }),
    async read() {
      await session.ready;
      session.check();
      return take();
    },
    async readBatch(limit = 64) {
      const count = viatomBound(limit, 1, 256);
      await session.ready;
      session.check();
      const out: ViatomLemReading[] = [];
      while (out.length < count) {
        const r = take();
        if (!r) break;
        out.push(r);
      }
      return out;
    },
    metadata: () => ({
      profile: o.profile,
      model: "LEM1",
      sdkModelId: 27,
      deviceId: o.expectedDeviceId,
      mode: "readonly-passive-setup",
      identity: "selected-link-no-native-identity",
      integrity: "header-length-only-no-trailer-validation",
      automaticPolling: false,
      automaticClockSync: false,
      nativeSensorWaveforms: false,
      maxFrameBytes: max,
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
