import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import { createViatomFhr666Decoder, decodeViatomFhr666Data } from "./codec.js";
import type {
  ViatomFhr666Options,
  ViatomFhr666Connection,
  ViatomFhr666Frame,
  ViatomFhr666Reading,
  ViatomFhr666Info,
} from "./types.js";
export const viatomFhr666Gatt = Object.freeze({
  service: "0000ae30-0000-1000-8000-00805f9b34fb",
  command: "0000ae01-0000-1000-8000-00805f9b34fb",
  response: "0000ae02-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536,
});
export function snapshotFhr666(
  input: ViatomFhr666Options,
): ViatomFhr666Options {
  if (
    !input ||
    input.profile !== "fhr666-sdk139" ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function") ||
    [
      "startup",
      "expectedSerial",
      "setTime",
      "pollIntervalMs",
      "audioEncoding",
      "sampleRateHz",
      "model",
    ].some((k) => Object.hasOwn(input, k))
  )
    throw new ViatomError("input");
  viatomBound(input.maxFrameBytes ?? 4099, 7, 4099);
  viatomBound(input.maxBufferedFrames ?? 64, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    ...(input.expectedDeviceNameBytes !== undefined
      ? {
          expectedDeviceNameBytes: Uint8Array.from(
            viatomBytes(input.expectedDeviceNameBytes, 4, 4),
          ),
        }
      : {}),
  };
}
/** Passive source SDK28 receiver. One bounded info/audio/opaque queue;no source query/control writer exists. */
export function createViatomFhr666(
  input: ViatomFhr666Options,
): ViatomFhr666Connection {
  const o = snapshotFhr666(input),
    max = o.maxFrameBytes ?? 4099,
    capacity = o.maxBufferedFrames ?? 64,
    budget = o.maxBufferedBytes ?? 1048576,
    decoder = createViatomFhr666Decoder(max),
    queue = createViatomQueue<{ reading: ViatomFhr666Reading; charge: number }>(
      capacity,
    );
  let received = 0,
    delivered = 0,
    discarded = 0,
    queuedBytes = 0,
    audioBytes = 0,
    nameBytes: Uint8Array | null = null,
    lastInfo: ViatomFhr666Info | null = null,
    closing: ReturnType<ViatomFhr666Connection["close"]> | undefined;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const session = createViatomCommandSession<ViatomFhr666Frame>({
    ...o,
    protocol: viatomFhr666Gatt,
    decoder,
    encode: () => {
      throw new ViatomError("unsupported");
    },
    matches: () => false,
    validate: () => {},
    rejectPartialWithoutRequest: false,
    initialize: async () => {},
    onUnsolicited: (frame) => {
      const data = decodeViatomFhr666Data(frame),
        pin = o.expectedDeviceNameBytes ?? nameBytes;
      if (
        data.kind === "info" &&
        pin &&
        !pin.every((b, i) => b === data.deviceNameBytes[i])
      )
        throw new ViatomError("ownership");
      const charge =
        frame.raw.byteLength +
        frame.payload.byteLength +
        frame.trailerRaw.byteLength +
        data.raw.byteLength +
        (data.kind === "info"
          ? data.deviceNameBytes.byteLength +
            data.unparsedMiddle.byteLength +
            data.extensions.byteLength +
            2 * data.deviceName.length
          : 0);
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({
        charge,
        reading: {
          kind: "fhr666-data",
          source: o.source,
          index: received,
          data,
          frame,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
          clockBasis: "host-receipt",
          ...(data.kind === "audio" ? { audioStartByteIndex: audioBytes } : {}),
        },
      });
      if (data.kind === "info") {
        nameBytes ??= data.deviceNameBytes.slice();
        lastInfo = structuredClone(data);
      }
      if (data.kind === "audio") audioBytes += data.raw.length;
      received++;
      queuedBytes += charge;
      return true;
    },
  });
  session.signal.addEventListener("abort", clear, { once: true });
  return Object.freeze<ViatomFhr666Connection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => ({
      profile: o.profile,
      model: "FHR-666(BLE)",
      sdkModelId: 28,
      deviceId: o.expectedDeviceId,
      mode: "passive-zero-write",
      identity: "selected-link-and-stable-reported-name-not-serial",
      explicitDeviceNamePin: o.expectedDeviceNameBytes !== undefined,
      reportedDeviceNameBytes: nameBytes?.slice() ?? null,
      lastInfo: lastInfo ? structuredClone(lastInfo) : null,
      integrity: "header-length-only-no-checksum",
      automaticClockSync: false,
      automaticPolling: false,
      audioEncoding: "unspecified",
      continuity: "not-established",
      maxFrameBytes: max,
      maxBufferedFrames: capacity,
      maxBufferedBytes: budget,
    }),
    async read() {
      await session.ready;
      session.check();
      const next = queue.shift();
      if (!next) return null;
      queuedBytes -= next.charge;
      delivered++;
      return next.reading;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      queuedBytes,
      receivedRecords: received,
      deliveredRecords: delivered,
      discardedRecords: discarded,
      pendingBytes: decoder.bufferedBytes,
      receivedAudioBytes: audioBytes,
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
