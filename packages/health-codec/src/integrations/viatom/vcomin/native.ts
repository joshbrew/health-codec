import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import { pcOximetryFffGatt } from "../pc-oximetry/gatt.js";
import { createViatomVcominDecoder, decodeViatomVcominData } from "./codec.js";
import type {
  ViatomVcominOptions,
  ViatomVcominConnection,
  ViatomVcominFrame,
  ViatomVcominReading,
} from "./types.js";
/** Shared reviewed FFF UUID constants do not identify a product or select its decoder. */
export const viatomVcominGatt = pcOximetryFffGatt;
export function snapshotVcomin(
  input: ViatomVcominOptions,
): ViatomVcominOptions {
  if (
    !input ||
    input.profile !== "vcomin-sdk139" ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function") ||
    [
      "startup",
      "expectedSerial",
      "expectedSerialBytes",
      "expectedDeviceNameBytes",
      "expectedInfoPayload",
      "setTime",
      "pollIntervalMs",
      "model",
    ].some((k) => Object.hasOwn(input, k))
  )
    throw new ViatomError("input");
  viatomBound(input.maxBufferedFrames ?? 32, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 65536, 1, 67108864);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
  };
}
/** SDK21 passive receiver,complete native tuples,one13-byte-charge FIFO and canonical owned GATT lifetime. */
export function createViatomVcomin(
  input: ViatomVcominOptions,
): ViatomVcominConnection {
  const o = snapshotVcomin(input),
    capacity = o.maxBufferedFrames ?? 32,
    budget = o.maxBufferedBytes ?? 65536,
    decoder = createViatomVcominDecoder(),
    queue = createViatomQueue<ViatomVcominReading>(capacity);
  let received = 0,
    delivered = 0,
    discarded = 0,
    queuedBytes = 0,
    closing: ReturnType<ViatomVcominConnection["close"]> | undefined;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const session = createViatomCommandSession<ViatomVcominFrame>({
    ...o,
    protocol: viatomVcominGatt,
    decoder,
    encode: () => {
      throw new ViatomError("unsupported");
    },
    matches: () => false,
    validate: () => {},
    rejectPartialWithoutRequest: false,
    initialize: async () => {},
    onUnsolicited: (frame) => {
      const data = decodeViatomVcominData(frame),
        charge =
          frame.raw.byteLength + frame.payload.byteLength + data.raw.byteLength;
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({
        kind: "vcomin-data",
        source: o.source,
        index: received,
        data,
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
        clockBasis: "host-receipt",
      });
      received++;
      queuedBytes += charge;
      return true;
    },
  });
  session.signal.addEventListener("abort", clear, { once: true });
  return Object.freeze<ViatomVcominConnection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => ({
      profile: o.profile,
      model: "VCOMIN",
      sdkModelId: 21,
      deviceId: o.expectedDeviceId,
      mode: "passive-zero-write",
      identity: "selected-link-no-native-identity",
      integrity: "header-only-no-checksum",
      automaticClockSync: false,
      automaticPolling: false,
      continuity: "not-established",
      commonHeartRateSource: "hr2Raw",
      maxBufferedFrames: capacity,
      maxBufferedBytes: budget,
    }),
    async read() {
      await session.ready;
      session.check();
      const r = queue.shift();
      if (!r) return null;
      queuedBytes -=
        r.frame.raw.byteLength +
        r.frame.payload.byteLength +
        r.data.raw.byteLength;
      delivered++;
      return r;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      queuedBytes,
      receivedRecords: received,
      deliveredRecords: delivered,
      discardedRecords: discarded,
      pendingBytes: decoder.bufferedBytes,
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
