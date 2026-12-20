import { createSource } from "../../../core/index.js";
import { ViatomError, viatomGatt } from "../types.js";
import { viatomBound } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import {
  createViatomAirBpDecoder,
  encodeViatomAirBpRequest,
  decodeViatomAirBpInfo,
  decodeViatomAirBpBattery,
  decodeViatomAirBpConfig,
  decodeViatomAirBpLive,
} from "./codec.js";
import type {
  ViatomAirBpOptions,
  ViatomAirBpConnection,
  ViatomAirBpFrame,
  ViatomAirBpInfo,
  ViatomAirBpReading,
} from "./types.js";
export const viatomAirBpGatt = viatomGatt.oxy;
export function snapshotAirBp(input: ViatomAirBpOptions): ViatomAirBpOptions {
  const p = input?.expectedInfo;
  if (
    !input ||
    input.profile !== "airbp-sdk139" ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function") ||
    !p ||
    typeof p.serial !== "string" ||
    !/^[\x20-\x7e]{1,11}$/.test(p.serial) ||
    typeof p.branch !== "string" ||
    !/^[\x20-\x7e]{8}$/.test(p.branch) ||
    !Array.isArray(p.firmware) ||
    p.firmware.length !== 4 ||
    [...p.firmware].some((n) => !Number.isInteger(n) || n < 0 || n > 255)
  )
    throw new ViatomError("input");
  viatomBound(p.deviceType, 0, 65535);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  viatomBound(input.writePauseMs ?? 0, 0, 1000);
  viatomBound(input.maxPayloadBytes ?? 8192, 1, 65535);
  viatomBound(input.maxBufferedFrames ?? 32, 1, 256);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfo: {
      serial: p.serial,
      branch: p.branch,
      firmware: [p.firmware[0], p.firmware[1], p.firmware[2], p.firmware[3]],
      deviceType: p.deviceType,
    },
  };
}
/** Selected read-only AirBP. E1-only setup,passive bounded pressure/state/result queue;explicit E4/00 queries.
 * No SDK time sync,start/test/stop/deflate/config/reset commands,autonomous polling,replay or background acquisition.
 */
export function createViatomAirBp(
  input: ViatomAirBpOptions,
): ViatomAirBpConnection {
  const o = snapshotAirBp(input),
    max = o.maxBufferedFrames ?? 32,
    decoder = createViatomAirBpDecoder(o.maxPayloadBytes),
    queue: ViatomAirBpReading[] = [];
  let info: ViatomAirBpInfo | undefined,
    infoResponse: ViatomAirBpFrame | undefined,
    received = 0,
    delivered = 0,
    discarded = 0,
    closing: ReturnType<ViatomAirBpConnection["close"]> | undefined;
  const validate = (frame: ViatomAirBpFrame) => {
    if (frame.status !== 0) throw new ViatomError("device", frame.status);
  };
  const pin = (frame: ViatomAirBpFrame) => {
    const next = decodeViatomAirBpInfo(frame.payload),
      p = o.expectedInfo;
    if (
      next.serial !== p.serial ||
      new TextDecoder().decode(next.branchBytes) !== p.branch ||
      next.deviceType !== p.deviceType ||
      next.firmware.some((n, i) => n !== p.firmware[i])
    )
      throw new ViatomError("ownership");
    info = next;
    infoResponse = frame;
    return structuredClone(next);
  };
  const session = createViatomCommandSession<ViatomAirBpFrame>({
    ...o,
    protocol: viatomAirBpGatt,
    decoder,
    encode: (command) => encodeViatomAirBpRequest(command as 0 | 225 | 228),
    matches: () => true,
    validate,
    rejectPartialWithoutRequest: false,
    onUnsolicited: (frame) => {
      if (![4, 6, 7, 8].includes(frame.command)) return false;
      validate(frame);
      const data = decodeViatomAirBpLive(
        frame.command as 4 | 6 | 7 | 8,
        frame.payload,
      );
      if (queue.length >= max) throw new ViatomError("capacity");
      queue.push({
        kind: "airbp-live",
        source: o.source,
        index: received++,
        data,
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
        clockBasis: "host-receipt",
      });
      return true;
    },
    initialize: async (exchange) => {
      pin(await exchange(225));
    },
  });
  return Object.freeze<ViatomAirBpConnection>({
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
        mode: "readonly-push",
        automaticPolling: false,
        automaticClockSync: false,
        continuity: "not-established",
      };
    },
    getInfo: () =>
      session.operation(async () => pin(await session.exchange(225))),
    getBattery: () =>
      session.operation(async () => {
        const frame = await session.exchange(228);
        return { data: decodeViatomAirBpBattery(frame.payload), frame };
      }),
    getConfig: () =>
      session.operation(async () => {
        const frame = await session.exchange(0);
        return { data: decodeViatomAirBpConfig(frame.payload), frame };
      }),
    async read() {
      await session.ready;
      session.check();
      const r = queue.shift();
      if (r) delivered++;
      return r ?? null;
    },
    stats: () => ({
      ...session.stats(),
      receivedPushFrames: received,
      deliveredPushFrames: delivered,
      queuedFrames: queue.length,
      pendingBytes: decoder.bufferedBytes,
      discardedFrames: discarded,
    }),
    close() {
      if (closing) return closing;
      discarded += queue.length;
      queue.length = 0;
      const partialBytes = decoder.bufferedBytes;
      return (closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false as const,
        discardedFrames: discarded,
        partialBytes,
      })));
    },
  });
}
