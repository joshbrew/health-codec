import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import {
  createViatomAoj20aDecoder,
  encodeViatomAoj20aRequest,
  decodeViatomAoj20aInfo,
  decodeViatomAoj20aTemperature,
  decodeViatomAoj20aError,
  decodeViatomAoj20aRecord,
} from "./codec.js";
import type {
  ViatomAoj20aOptions,
  ViatomAoj20aConnection,
  ViatomAoj20aFrame,
  ViatomAoj20aInfo,
  ViatomAoj20aReading,
  ViatomAoj20aHistoryOptions,
  ViatomAoj20aRecord,
} from "./types.js";
export const viatomAoj20aGatt = Object.freeze({
  service: "0000ffe0-0000-1000-8000-00805f9b34fb",
  command: "0000ffe2-0000-1000-8000-00805f9b34fb",
  response: "0000ffe1-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536,
});
export function snapshotAoj20a(
  input: ViatomAoj20aOptions,
): ViatomAoj20aOptions {
  if (
    !input ||
    input.profile !== "aoj20a-sdk139-readonly" ||
    [
      "family",
      "model",
      "expectedSerial",
      "startup",
      "setTime",
      "deleteHistory",
    ].some((k) => Object.hasOwn(input, k))
  )
    throw new ViatomError("input");
  if (input.expectedVersionRaw !== undefined)
    viatomBound(input.expectedVersionRaw, 0, 255);
  viatomBound(input.maxQueuedPackets ?? 32, 1, 4096);
  viatomBound(input.maxQueuedBytes ?? 65536, 1, 4194304);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
  };
}
/** Selected AOJ-20A readonly facade:INFO-only setup,passive live/errors,explicit temperature/history requests. Shared native ownership/lifetime, no SDK or automatic clock/deletion writes. */
export function createViatomAoj20a(
  input: ViatomAoj20aOptions,
): ViatomAoj20aConnection {
  const o = snapshotAoj20a(input),
    capacity = o.maxQueuedPackets ?? 32,
    budget = o.maxQueuedBytes ?? 65536,
    queue = createViatomQueue<{ reading: ViatomAoj20aReading; charge: number }>(
      capacity,
    );
  let info: ViatomAoj20aInfo | undefined,
    infoResponse: ViatomAoj20aFrame | undefined,
    receivedPackets = 0,
    queuedBytes = 0,
    discardedPackets = 0;
  let temperatureWaiter: ((reading?: ViatomAoj20aReading) => void) | undefined;
  let history:
    | {
        queue: ReturnType<typeof createViatomQueue<ViatomAoj20aFrame>>;
        max: number;
        received: number;
        ended: boolean;
        wake?: () => void;
      }
    | undefined;
  const clear = () => {
    discardedPackets += queue.clear();
    queuedBytes = 0;
    temperatureWaiter?.();
    history?.queue.clear();
    history?.wake?.();
  };
  function pin(frame: ViatomAoj20aFrame) {
    const next = decodeViatomAoj20aInfo(frame.payload);
    if (
      o.expectedVersionRaw !== undefined &&
      o.expectedVersionRaw !== next.versionRaw
    )
      throw new ViatomError("ownership");
    info = next;
    infoResponse = frame;
    return structuredClone(next);
  }
  const session = createViatomCommandSession<ViatomAoj20aFrame>({
    ...o,
    protocol: viatomAoj20aGatt,
    decoder: createViatomAoj20aDecoder(),
    rejectPartialWithoutRequest: false,
    encode: (command) =>
      encodeViatomAoj20aRequest(
        command === 197
          ? "info"
          : command === 195
            ? "history"
            : command === 193
              ? "temperature"
              : (() => {
                  throw new ViatomError("input");
                })(),
      ),
    matches: () => true,
    validate: () => {},
    onUnsolicited: (frame) => {
      if (frame.command === 195) {
        if (!history || history.ended) return false;
        if (frame.payload.length >= 8 && ++history.received > history.max)
          throw new ViatomError("capacity");
        if (frame.payload.length < 8) history.ended = true;
        history.queue.push(frame);
        history.wake?.();
        return true;
      }
      if (frame.command !== 193 && frame.command !== 206) return false;
      const charge = frame.raw.length + 2 * frame.payload.length;
      if (
        !temperatureWaiter &&
        (queue.size >= capacity || charge > budget - queuedBytes)
      )
        throw new ViatomError("capacity");
      const data =
          frame.command === 193
            ? decodeViatomAoj20aTemperature(frame.payload)
            : decodeViatomAoj20aError(frame.payload),
        reading: ViatomAoj20aReading = {
          kind: "aoj20a-live",
          source: o.source,
          index: receivedPackets++,
          data,
          frame,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
          clockBasis: "host-receipt",
        };
      if (temperatureWaiter) {
        const resolve = temperatureWaiter;
        temperatureWaiter = undefined;
        resolve(reading);
      } else {
        queue.push({ reading, charge });
        queuedBytes += charge;
      }
      return true;
    },
    initialize: async (exchange) => {
      pin(await exchange(197));
    },
  });
  session.signal.addEventListener("abort", clear, { once: true });
  let closing: ReturnType<ViatomAoj20aConnection["close"]> | undefined;
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info || !infoResponse) throw new ViatomError("closed");
      return {
        model: "AOJ-20A" as const,
        sdkModelId: 18 as const,
        profile: o.profile,
        deviceId: o.expectedDeviceId,
        identity: "selected-link-no-native-serial" as const,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        mode: "readonly-passive" as const,
        automaticClockSync: false as const,
        automaticPolling: false as const,
      };
    },
    getInfo: () =>
      session.operation(async () => pin(await session.exchange(197))),
    read: () =>
      session.operation(async () => {
        const next = queue.shift();
        if (!next) return null;
        queuedBytes -= next.charge;
        return next.reading;
      }),
    requestTemperature: () =>
      session.operation(async () => {
        const reply = new Promise<ViatomAoj20aReading | undefined>(
          (resolve) => {
            temperatureWaiter = resolve;
          },
        );
        try {
          await session.send(193);
          const next = await session.bounded(() => reply);
          session.check();
          if (!next) throw new ViatomError("closed");
          return next;
        } finally {
          temperatureWaiter = undefined;
        }
      }),
    async readHistory(input: ViatomAoj20aHistoryOptions = {}) {
      if (!input || typeof input !== "object") throw new ViatomError("input");
      const p = { ...input },
        max = viatomBound(p.maxRecords ?? 256, 0, 4096),
        duration = viatomBound(p.timeoutMs ?? 30000, 1, 300000);
      if (p.onRecord !== undefined && typeof p.onRecord !== "function")
        throw new ViatomError("input");
      return session.operation(
        () =>
          session.bounded(async () => {
            const active = {
              queue: createViatomQueue<ViatomAoj20aFrame>(max + 1),
              max,
              received: 0,
              ended: false,
              wake: undefined as (() => void) | undefined,
            };
            history = active;
            const records: ViatomAoj20aRecord[] = [],
              frames: ViatomAoj20aFrame[] = [];
            try {
              const request = await session.send(195);
              for (;;) {
                session.check();
                const frame = active.queue.shift();
                if (!frame) {
                  await new Promise<void>((resolve) => {
                    active.wake = resolve;
                  });
                  active.wake = undefined;
                  continue;
                }
                if (frame.payload.length < 8)
                  return {
                    source: o.source,
                    model: "AOJ-20A" as const,
                    records,
                    frames,
                    end: frame,
                    request: request.raw,
                    complete: true as const,
                    completion: "source-C3-terminator" as const,
                  };
                const record = decodeViatomAoj20aRecord(frame.payload);
                records.push(record);
                frames.push(frame);
                if (p.onRecord)
                  await session.bounded(async () => {
                    await p.onRecord!(
                      structuredClone(record),
                      structuredClone(frame),
                    );
                  });
              }
            } finally {
              active.queue.clear();
              active.wake?.();
              if (history === active) history = undefined;
            }
          }, duration),
        p.signal,
      );
    },
    stats: () => ({
      ...session.stats(),
      receivedPackets,
      queuedPackets: queue.size,
      queuedBytes,
      discardedPackets,
    }),
    close: () => {
      if (closing) return closing;
      clear();
      return (closing = session
        .close()
        .then((r) => ({
          ...r,
          nativeAcquisitionStopped: false as const,
          discardedPackets,
        })));
    },
  });
}
