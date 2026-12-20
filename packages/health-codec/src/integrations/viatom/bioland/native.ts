import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import {
  createViatomBiolandDecoder,
  encodeViatomBiolandRequest,
  decodeViatomBiolandData,
  decodeViatomBiolandInfo,
  snapshotBiolandClock,
} from "./codec.js";
import type {
  ViatomBiolandOptions,
  ViatomBiolandConnection,
  ViatomBiolandReading,
  ViatomBiolandClock,
  ViatomBiolandFrame,
  ViatomBiolandInfo,
} from "./types.js";
/** Exact SDK1.3.9 manager route. README1003 conflicts and is not selected,probed or inferred. */
export const viatomBiolandGatt = Object.freeze({
  service: "00001000-0000-1000-8000-00805f9b34fb",
  command: "00001001-0000-1000-8000-00805f9b34fb",
  response: "00001002-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536,
});
export function snapshotBioland(
  input: ViatomBiolandOptions,
): ViatomBiolandOptions {
  if (
    !input ||
    input.profile !== "bioland-bgm-sdk139" ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function")
  )
    throw new ViatomError("input");
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  viatomBound(input.writePauseMs ?? 0, 0, 1000);
  viatomBound(input.maxBufferedFrames ?? 32, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 65536, 1, 4194304);
  const expectedInfoPayload =
    input.expectedInfoPayload === undefined
      ? undefined
      : viatomBytes(input.expectedInfoPayload, 5, 251);
  if (expectedInfoPayload) decodeViatomBiolandInfo(expectedInfoPayload);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload,
    startupInfoClock:
      input.startupInfoClock === undefined
        ? undefined
        : snapshotBiolandClock(input.startupInfoClock),
  };
}
const clockBytes = (c: ViatomBiolandClock) =>
  Uint8Array.of(c.year - 2000, c.month, c.day, c.hour, c.minute, c.second);
type TerminalReading = Awaited<
  ReturnType<ViatomBiolandConnection["getGlucose"]>
>["reading"];
/** Selected passive-first Bioland82 client. Explicit clock-bearing queries,one bounded FIFO/shared lifetime,no ambient clock or polling. */
export function createViatomBioland(
  input: ViatomBiolandOptions,
): ViatomBiolandConnection {
  const o = snapshotBioland(input),
    decoder = createViatomBiolandDecoder(),
    capacity = o.maxBufferedFrames ?? 32,
    budget = o.maxBufferedBytes ?? 65536,
    queue = createViatomQueue<{
      reading: ViatomBiolandReading;
      charge: number;
    }>(capacity);
  let info: ViatomBiolandInfo | undefined,
    infoResponse: ViatomBiolandFrame | undefined,
    received = 0,
    delivered = 0,
    queuedBytes = 0,
    discarded = 0,
    terminal: ((reading?: TerminalReading) => void) | undefined,
    closing: ReturnType<ViatomBiolandConnection["close"]> | undefined;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
    terminal?.();
  };
  const acceptInfo = (frame: ViatomBiolandFrame) => {
    const next = decodeViatomBiolandInfo(frame.payload),
      pin = o.expectedInfoPayload;
    if (
      pin &&
      (pin.length !== frame.payload.length ||
        pin.some((b, i) => b !== frame.payload[i]))
    )
      throw new ViatomError("ownership");
    info = next;
    infoResponse = structuredClone(frame);
    return next;
  };
  const session = createViatomCommandSession<ViatomBiolandFrame>({
    ...o,
    protocol: viatomBiolandGatt,
    decoder,
    rejectPartialWithoutRequest: false,
    matches: () => true,
    encode: (command, _seq, body) => {
      if ((command !== 0 && command !== 3) || body.length !== 6)
        throw new ViatomError("input");
      return encodeViatomBiolandRequest(command === 0 ? "info" : "glucose", {
        year: 2000 + body[0],
        month: body[1],
        day: body[2],
        hour: body[3],
        minute: body[4],
        second: body[5],
      });
    },
    validate: (frame) => {
      decodeViatomBiolandData(frame);
      if (frame.command === 0) acceptInfo(frame);
    },
    onUnsolicited: (frame) => {
      const data = decodeViatomBiolandData(frame);
      if (data.kind === "info") acceptInfo(frame);
      const reading: ViatomBiolandReading = {
        kind: "bioland-bgm-data",
        source: o.source,
        index: received++,
        data,
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
        clockBasis: "host-receipt",
      };
      if (terminal && (data.kind === "glucose" || data.kind === "no-data")) {
        const resolve = terminal;
        terminal = undefined;
        delivered++;
        resolve(reading as TerminalReading);
        return true;
      }
      const extra =
          data.kind === "info"
            ? data.serialBytes.length
            : data.kind === "glucose" || data.kind === "countdown"
              ? data.extensions.length
              : 0,
        charge =
          frame.raw.length + frame.payload.length + data.raw.length + extra;
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({ reading, charge });
      queuedBytes += charge;
      return true;
    },
    initialize: async (exchange) => {
      if (o.startupInfoClock) await exchange(0, clockBytes(o.startupInfoClock));
    },
  });
  session.signal.addEventListener("abort", clear, { once: true });
  return Object.freeze<ViatomBiolandConnection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => ({
      profile: o.profile,
      model: "Bioland-BGM",
      sdkModelId: 82,
      deviceId: o.expectedDeviceId,
      identity:
        info && o.expectedInfoPayload
          ? "selected-link-info-pin"
          : "selected-link",
      ...(info
        ? {
            info: structuredClone(info),
            infoResponse: structuredClone(infoResponse),
          }
        : {}),
      startupInfoClock: o.startupInfoClock
        ? { ...o.startupInfoClock }
        : undefined,
      automaticClockGeneration: false,
      automaticPolling: false,
      requestClockEffect: "not-established",
      continuity: "not-established",
      gattConflict: "SDK1.3.9-write1001-vs-manufacturer-readme1003",
    }),
    async getInfo(inputClock) {
      const c = snapshotBiolandClock(inputClock);
      return session.operation(async () => {
        const frame = await session.exchange(0, clockBytes(c));
        const data = decodeViatomBiolandInfo(frame.payload);
        return { data, frame, requestClock: c };
      });
    },
    async getGlucose(inputClock) {
      const c = snapshotBiolandClock(inputClock);
      return session.operation(async () => {
        const next = new Promise<TerminalReading | undefined>((resolve) => {
          terminal = resolve;
        });
        try {
          const request = await session.send(3, clockBytes(c)),
            reading = await session.bounded(() => next);
          session.check();
          if (!reading) throw new ViatomError("closed");
          return {
            reading,
            request: request.raw,
            correlation: "host-request-window" as const,
          };
        } finally {
          terminal = undefined;
        }
      });
    },
    async read() {
      await session.ready;
      session.check();
      const slot = queue.shift();
      if (!slot) return null;
      queuedBytes -= slot.charge;
      delivered++;
      return slot.reading;
    },
    stats: () => ({
      ...session.stats(),
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      queuedFrames: queue.size,
      queuedBytes,
      discardedFrames: discarded,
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
          discardedFrames: discarded,
          partialBytes,
          nativeAcquisitionStopped: false as const,
        })));
    },
  });
}
