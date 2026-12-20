import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import {
  createViatomBpm188Decoder,
  encodeViatomBpm188Request,
  decodeViatomBpm188Info,
  decodeViatomBpm188Data,
} from "./codec.js";
import type {
  ViatomBpm188Options,
  ViatomBpm188Connection,
  ViatomBpm188Frame,
  ViatomBpm188Info,
  ViatomBpm188Reading,
  ViatomBpm188HistoryReading,
  ViatomBpm188History,
  ViatomBpm188HistoryOptions,
} from "./types.js";
export const viatomBpm188Gatt = Object.freeze({
  service: "000018f0-0000-1000-8000-00805f9b34fb",
  command: "00002af1-0000-1000-8000-00805f9b34fb",
  response: "00002af0-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536,
});
export function snapshotBpm188(
  input: ViatomBpm188Options,
): ViatomBpm188Options {
  if (
    !input ||
    input.profile !== "bpm188-sdk139" ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function") ||
    !Array.isArray(input.expectedVersion) ||
    input.expectedVersion.length !== 2 ||
    [...input.expectedVersion].some(
      (n) => !Number.isInteger(n) || n < 0 || n > 255,
    )
  )
    throw new ViatomError("input");
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  viatomBound(input.writePauseMs ?? 0, 0, 1000);
  viatomBound(input.maxBufferedFrames ?? 32, 1, 256);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedVersion: [input.expectedVersion[0], input.expectedVersion[1]],
  };
}
export function bpm188HistoryPolicy(o: ViatomBpm188HistoryOptions = {}) {
  if (!o || typeof o !== "object") throw new ViatomError("input");
  return {
    ...o,
    maxRecords: viatomBound(o.maxRecords ?? 4096, 1, 65536),
    maxBytes: viatomBound(o.maxBytes ?? 4194304, 1, 67108864),
    timeoutMs: viatomBound(o.timeoutMs ?? 30000, 1, 3600000),
  };
}
/** INFO-only setup;read-only state/history queries plus passive live events on the shared owned lifecycle.
 * History is one exclusive transaction completed only by record-shaped B3 markers for BOTH native banks0/1.
 */
export function createViatomBpm188(
  input: ViatomBpm188Options,
): ViatomBpm188Connection {
  const o = snapshotBpm188(input),
    decoder = createViatomBpm188Decoder(),
    queue: ViatomBpm188Reading[] = [],
    max = o.maxBufferedFrames ?? 32;
  let info: ViatomBpm188Info | undefined,
    infoResponse: ViatomBpm188Frame | undefined,
    index = 0,
    received = 0,
    delivered = 0,
    discarded = 0,
    closing: ReturnType<ViatomBpm188Connection["close"]> | undefined;
  let history:
    | {
        records: ViatomBpm188HistoryReading[];
        ends: [
          ViatomBpm188HistoryReading | undefined,
          ViatomBpm188HistoryReading | undefined,
        ];
        bytes: number;
        maxRecords: number;
        maxBytes: number;
        done: boolean;
        resolve: (value: ViatomBpm188History) => void;
        reject: (error: unknown) => void;
      }
    | undefined;
  const pin = (frame: ViatomBpm188Frame) => {
    const value = decodeViatomBpm188Info(frame.payload);
    if (
      value.mainVersionRaw !== o.expectedVersion[0] ||
      value.secondVersionRaw !== o.expectedVersion[1]
    )
      throw new ViatomError("ownership");
    info = value;
    infoResponse = frame;
    return structuredClone(value);
  };
  const session = createViatomCommandSession<ViatomBpm188Frame>({
    ...o,
    protocol: viatomBpm188Gatt,
    decoder,
    encode: (command) => encodeViatomBpm188Request(command as 3 | 23 | 24),
    matches: () => true,
    validate: () => {},
    rejectPartialWithoutRequest: false,
    onUnsolicited: (frame) => {
      if (![23, 24, 25, 26, 27].includes(frame.command)) return false;
      const data = decodeViatomBpm188Data(frame),
        entry: ViatomBpm188Reading = {
          kind: "bpm188-data",
          source: o.source,
          index: index++,
          data,
          frame,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
          clockBasis: "host-receipt",
        };
      if (data.kind === "history-record") {
        const h = history,
          id = data.record.deviceUserIdRaw;
        if (!h || h.done) throw new ViatomError("ownership");
        if ((id === 0 || id === 1) && h.ends[id])
          throw new ViatomError("ownership");
        if (
          h.records.length >= h.maxRecords ||
          h.bytes + frame.raw.length > h.maxBytes
        )
          throw new ViatomError("capacity");
        h.records.push(entry as ViatomBpm188HistoryReading);
        h.bytes += frame.raw.length;
        if (data.bankTerminal) {
          if (id !== 0 && id !== 1) throw new ViatomError("unsupported");
          h.ends[id] = entry as ViatomBpm188HistoryReading;
        }
        if (h.ends[0] && h.ends[1]) {
          h.done = true;
          h.resolve({
            source: o.source,
            requestRaw: encodeViatomBpm188Request(23),
            records: h.records,
            bankEnds: [h.ends[0], h.ends[1]],
            receivedBytes: h.bytes,
            complete: true,
            completion: "both-native-bank-terminals",
            integrity: "frame-xor-only",
          });
        }
        return true;
      }
      if (queue.length >= max) throw new ViatomError("capacity");
      queue.push(entry);
      received++;
      return true;
    },
    initialize: async (exchange) => {
      pin(await exchange(3));
    },
  });
  const abortHistory = () => {
    let error: unknown = new ViatomError("closed");
    try {
      session.check();
    } catch (e) {
      error = e;
    }
    history?.reject(error);
  };
  session.signal.addEventListener("abort", abortHistory, { once: true });
  return Object.freeze<ViatomBpm188Connection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info) throw new ViatomError("closed");
      return {
        profile: o.profile,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse!),
        identity: "selected-link-and-firmware-only",
        mode: "readonly-push-and-history",
        automaticPolling: false,
        automaticClockSync: false,
        continuity: "not-established",
      };
    },
    getInfo: () =>
      session.operation(async () => pin(await session.exchange(3))),
    getState: () =>
      session.operation(async () => {
        const frame = await session.exchange(24),
          data = decodeViatomBpm188Data(frame);
        if (data.kind !== "state") throw new ViatomError("format");
        return { data, frame };
      }),
    readHistory(options = {}) {
      const p = bpm188HistoryPolicy(options);
      return session.operation(
        async () =>
          session.bounded(async () => {
            let resolve!: (value: ViatomBpm188History) => void,
              reject!: (error: unknown) => void;
            const result = new Promise<ViatomBpm188History>((a, b) => {
              resolve = a;
              reject = b;
            });
            void result.catch(() => {});
            history = {
              records: [],
              ends: [undefined, undefined],
              bytes: 0,
              maxRecords: p.maxRecords,
              maxBytes: p.maxBytes,
              done: false,
              resolve,
              reject,
            };
            try {
              await session.send(23);
              return await result;
            } finally {
              history = undefined;
            }
          }, p.timeoutMs),
        p.signal,
      );
    },
    async read() {
      await session.ready;
      session.check();
      const r = queue.shift();
      if (r) delivered++;
      return r ?? null;
    },
    stats: () => ({
      ...session.stats(),
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      queuedFrames: queue.length,
      pendingBytes: decoder.bufferedBytes,
      historyActive: !!history,
    }),
    close() {
      if (closing) return closing;
      abortHistory();
      session.signal.removeEventListener("abort", abortHistory);
      discarded += queue.length;
      queue.length = 0;
      const partialBytes = decoder.bufferedBytes;
      return (closing = session
        .close()
        .then((r) => ({
          ...r,
          nativeAcquisitionStopped: false as const,
          discardedFrames: discarded,
          partialBytes,
        })));
    },
  });
}
