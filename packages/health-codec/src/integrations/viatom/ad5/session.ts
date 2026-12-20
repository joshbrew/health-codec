import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import {
  createViatomAd5Decoder,
  decodeViatomAd5Data,
  encodeViatomAd5Control,
} from "./codec.js";
import type {
  ViatomAd5SessionOptions,
  ViatomAd5SessionProfile,
  ViatomAd5ProfileMetadata,
  ViatomAd5Connection,
  ViatomAd5Frame,
  ViatomAd5Reading,
  ViatomAd5ControlReceipt,
} from "./types.js";
export function snapshotAd5Session<
  O extends ViatomAd5SessionOptions & { readonly profile: string },
>(input: O, expectedProfile: string): O {
  if (
    !input ||
    input.profile !== expectedProfile ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function") ||
    (input.startup !== undefined && input.startup !== "realtime") ||
    ["expectedSerial", "setTime", "pollIntervalMs", "model"].some((k) =>
      Object.hasOwn(input, k),
    )
  )
    throw new ViatomError("input");
  viatomBound(input.controlDelayMs ?? 2000, 0, 30000);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  viatomBound(input.maxBufferedFrames ?? 32, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 262144, 1, 67108864);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    ...(input.expectedSerialBytes !== undefined
      ? {
          expectedSerialBytes: Uint8Array.from(
            viatomBytes(input.expectedSerialBytes, 8, 8),
          ),
        }
      : {}),
  };
}
/** Shared selected-profile engine;literal device policy owns transport/metadata. */
export function createAd5Session<const P extends ViatomAd5SessionProfile>(
  input: ViatomAd5SessionOptions & { readonly profile: P["profile"] },
  policy: P,
): ViatomAd5Connection<ViatomAd5ProfileMetadata<P>> {
  const o = snapshotAd5Session(input, policy.profile),
    capacity = o.maxBufferedFrames ?? 32,
    budget = o.maxBufferedBytes ?? 262144,
    delay = o.controlDelayMs ?? 2000,
    decoder = createViatomAd5Decoder(),
    queue = createViatomQueue<{ reading: ViatomAd5Reading; charge: number }>(
      capacity,
    );
  let received = 0,
    delivered = 0,
    discarded = 0,
    queuedBytes = 0,
    serial: Uint8Array | null = null,
    serialText: string | null = null,
    lastControl: ViatomAd5ControlReceipt | null = null,
    closing: ReturnType<ViatomAd5Connection["close"]> | undefined;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const session = createViatomCommandSession<ViatomAd5Frame>({
    ...o,
    protocol: policy.gatt,
    decoder,
    encode: (command) => {
      if (command !== 1 && command !== 2) throw new ViatomError("unsupported");
      return encodeViatomAd5Control(
        command === 1 ? "start-realtime" : "stop-realtime",
      );
    },
    matches: () => false,
    validate: () => {},
    rejectPartialWithoutRequest: false,
    initialize: async () => {},
    onUnsolicited: (frame) => {
      const data = decodeViatomAd5Data(frame),
        pin = o.expectedSerialBytes ?? serial;
      if (pin && !pin.every((b, i) => b === data.serialBytes[i]))
        throw new ViatomError("ownership");
      if (!serial) {
        serial = data.serialBytes.slice();
        serialText = data.serial;
      }
      const charge =
        frame.raw.byteLength +
        frame.payload.byteLength +
        data.raw.byteLength +
        data.serialBytes.byteLength +
        data.unparsedTail.byteLength +
        2 * (data.serial?.length ?? 0);
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({
        charge,
        reading: {
          kind: "ad5-data",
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
  const wait = () =>
    new Promise<void>((resolve, reject) => {
      const stop = () => {
          clearTimeout(timer);
          session.signal.removeEventListener("abort", stop);
          reject(new ViatomError("aborted"));
        },
        timer = setTimeout(() => {
          session.signal.removeEventListener("abort", stop);
          resolve();
        }, delay);
      session.signal.addEventListener("abort", stop, { once: true });
      if (session.signal.aborted) stop();
    });
  const control = (start: boolean) =>
    session.operation(() =>
      session.bounded(async () => {
        await wait();
        session.check();
        const receipt = await session.send(start ? 1 : 2);
        const result: ViatomAd5ControlReceipt = {
          control: start ? "start-realtime" : "stop-realtime",
          ...receipt,
        };
        lastControl = { ...result, raw: result.raw.slice() };
        return result;
      }),
    );
  const ready = session.ready.then(async () => {
    if (o.startup === "realtime") await control(true);
  });
  void ready.catch(session.fail);
  return Object.freeze<ViatomAd5Connection<ViatomAd5ProfileMetadata<P>>>({
    ready,
    get closed() {
      return session.closed;
    },
    metadata: () => ({
      profile: policy.profile,
      model: policy.model,
      sdkModelId: policy.sdkModelId,
      deviceId: o.expectedDeviceId,
      identity: "selected-link-and-stable-reported-serial",
      reportedSerialBytes: serial?.slice() ?? null,
      reportedSerial: serialText,
      explicitSerialPin: o.expectedSerialBytes !== undefined,
      integrity: "header-only-no-checksum",
      automaticClockSync: false,
      automaticPolling: false,
      continuity: "not-established",
      startup: o.startup ?? "passive",
      controlDelayMs: delay,
      lastControl: lastControl
        ? { ...lastControl, raw: lastControl.raw.slice() }
        : null,
      maxBufferedFrames: capacity,
      maxBufferedBytes: budget,
    }),
    async read() {
      await ready;
      session.check();
      const s = queue.shift();
      if (!s) return null;
      queuedBytes -= s.charge;
      delivered++;
      return s.reading;
    },
    async startRealtime() {
      await ready;
      return control(true);
    },
    async stopRealtime() {
      await ready;
      return control(false);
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
        partialBytes,
        discardedRecords: discarded,
        nativeAcquisitionStopped: false as const,
      })));
    },
  });
}
