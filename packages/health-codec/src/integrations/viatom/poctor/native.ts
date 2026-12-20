import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import { createViatomPoctorDecoder, decodeViatomPoctorData } from "./codec.js";
import type {
  ViatomPoctorOptions,
  ViatomPoctorConnection,
  ViatomPoctorFrame,
  ViatomPoctorReading,
} from "./types.js";
export const viatomPoctorGatt = Object.freeze({
  service: "00010203-0405-0607-0809-0a0b0c0d1910",
  command: "00010203-0405-0607-0809-0a0b0c0d2b11",
  response: "00010203-0405-0607-0809-0a0b0c0d2b10",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536,
});
export function snapshotPoctor(
  input: ViatomPoctorOptions,
): ViatomPoctorOptions {
  if (
    !input ||
    input.profile !== "poctor-m3102-sdk139" ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function") ||
    ["startup", "setTime", "expectedSerial", "pollIntervalMs"].some((k) =>
      Object.hasOwn(input, k),
    )
  )
    throw new ViatomError("input");
  viatomBound(input.maxRecordBytes ?? 2048, 2, 65536);
  viatomBound(input.maxBufferedFrames ?? 32, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 262144, 1, 67108864);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
  };
}
/** Passive zero-write Poctor79 receiver. Shared granted GATT/link ownership/lifecycle and bounded ring;no invented query/identity/time/acquisition commands. */
export function createViatomPoctor(
  input: ViatomPoctorOptions,
): ViatomPoctorConnection {
  const o = snapshotPoctor(input),
    max = o.maxRecordBytes ?? 2048,
    capacity = o.maxBufferedFrames ?? 32,
    budget = o.maxBufferedBytes ?? 262144,
    decoder = createViatomPoctorDecoder(max),
    queue = createViatomQueue<{ reading: ViatomPoctorReading; charge: number }>(
      capacity,
    );
  let received = 0,
    delivered = 0,
    discarded = 0,
    queuedBytes = 0,
    closing: ReturnType<ViatomPoctorConnection["close"]> | undefined;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const session = createViatomCommandSession<ViatomPoctorFrame>({
    ...o,
    protocol: viatomPoctorGatt,
    decoder,
    encode: () => {
      throw new ViatomError("unsupported");
    },
    matches: () => false,
    validate: () => {},
    rejectPartialWithoutRequest: false,
    initialize: async () => {},
    onUnsolicited: (frame) => {
      const data = decodeViatomPoctorData(frame),
        stringBytes =
          2 * (data.text?.length ?? 0) +
          (data.kind === "measurement"
            ? 2 * data.fields.reduce((n, s) => n + s.length, 0)
            : 0),
        charge =
          frame.raw.length +
          frame.payload.length +
          data.raw.length +
          stringBytes;
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({
        charge,
        reading: {
          kind: "poctor-data",
          source: o.source,
          index: received,
          data,
          frame,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
          clockBasis: "host-receipt",
        },
      });
      received++;
      queuedBytes += charge;
      return true;
    },
  });
  session.signal.addEventListener("abort", clear, { once: true });
  return Object.freeze<ViatomPoctorConnection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => ({
      profile: o.profile,
      model: "PoctorM3102",
      sdkModelId: 79,
      deviceId: o.expectedDeviceId,
      identity: "selected-link-no-native-identity",
      mode: "passive-zero-write",
      integrity: "crlf-only-no-checksum",
      automaticClockSync: false,
      automaticPolling: false,
      continuity: "not-established",
      maxRecordBytes: max,
      maxBufferedFrames: capacity,
      maxBufferedBytes: budget,
    }),
    async read() {
      await session.ready;
      session.check();
      const s = queue.shift();
      if (!s) return null;
      queuedBytes -= s.charge;
      delivered++;
      return s.reading;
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
      return (closing = session.close().then((r) => ({
        ...r,
        discardedRecords: discarded,
        partialBytes,
        nativeAcquisitionStopped: false as const,
      })));
    },
  });
}
