import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import { viatomFfeGatt } from "../pc-oximetry/gatt.js";
import { createViatomVtm20fDecoder, decodeViatomVtm20fData } from "./codec.js";
import type {
  ViatomVtm20fOptions,
  ViatomVtm20fConnection,
  ViatomVtm20fFrame,
  ViatomVtm20fReading,
} from "./types.js";
export const viatomVtm20fGatt = viatomFfeGatt;
export function snapshotVtm20f(
  input: ViatomVtm20fOptions,
): ViatomVtm20fOptions {
  if (
    !input ||
    input.profile !== "vtm20f-sdk139" ||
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
    ].some((k) => Object.hasOwn(input, k))
  )
    throw new ViatomError("input");
  viatomBound(input.maxFrameBytes ?? 255, 4, 255);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
  };
}
/** Passive SDK15 parameters/one-point PPG and full opaque records on one owned byte/count ring. */
export function createViatomVtm20f(
  input: ViatomVtm20fOptions,
): ViatomVtm20fConnection {
  const o = snapshotVtm20f(input),
    max = o.maxFrameBytes ?? 255,
    capacity = o.maxBufferedFrames ?? 128,
    budget = o.maxBufferedBytes ?? 1048576,
    decoder = createViatomVtm20fDecoder(max),
    queue = createViatomQueue<{ reading: ViatomVtm20fReading; charge: number }>(
      capacity,
    );
  let received = 0,
    delivered = 0,
    discarded = 0,
    queuedBytes = 0,
    wavePoints = 0,
    closing: ReturnType<ViatomVtm20fConnection["close"]> | undefined;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const session = createViatomCommandSession<ViatomVtm20fFrame>({
    ...o,
    protocol: viatomVtm20fGatt,
    decoder,
    encode: () => {
      throw new ViatomError("unsupported");
    },
    matches: () => false,
    validate: () => {},
    rejectPartialWithoutRequest: false,
    initialize: async () => {},
    onUnsolicited: (frame) => {
      const data = decodeViatomVtm20fData(frame),
        charge =
          frame.raw.byteLength +
          frame.payload.byteLength +
          frame.trailerRaw.byteLength +
          data.raw.byteLength +
          ("extensions" in data ? data.extensions.byteLength : 0);
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({
        charge,
        reading: {
          kind: "vtm20f-data",
          source: o.source,
          index: received,
          data,
          frame,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
          clockBasis: "host-receipt",
          ...(data.kind === "wave" ? { waveStartIndex: wavePoints } : {}),
        },
      });
      received++;
      queuedBytes += charge;
      if (data.kind === "wave") wavePoints++;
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
  return Object.freeze<ViatomVtm20fConnection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => ({
      profile: o.profile,
      model: "VTM 20F",
      sdkModelId: 15,
      deviceId: o.expectedDeviceId,
      mode: "passive-zero-write",
      identity: "selected-link-no-native-identity",
      integrity: "header-length-only-no-checksum",
      automaticClockSync: false,
      automaticPolling: false,
      continuity: "not-established",
      parameterDocumentedRateHz: 1,
      ppgDocumentedRateHz: 50,
      maxFrameBytes: max,
      maxBufferedFrames: capacity,
      maxBufferedBytes: budget,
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
      const out: ViatomVtm20fReading[] = [];
      while (out.length < count) {
        const r = take();
        if (!r) break;
        out.push(r);
      }
      return out;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      queuedBytes,
      receivedRecords: received,
      deliveredRecords: delivered,
      discardedRecords: discarded,
      pendingBytes: decoder.bufferedBytes,
      retainedWavePoints: wavePoints,
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return (closing = session.close().then((r) => ({
        ...r,
        discardedRecords: discarded,
        partialBytes,
        nativeAcquisitionStopped: false as const,
      })));
    },
  });
}
