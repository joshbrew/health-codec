import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomQueue } from "../bounded-queue.js";
import { createViatomCommandSession } from "../command-session.js";
import {
  decodeViatomS3Info,
  decodeViatomS3Data,
  viatomS3StreamMask,
} from "../oxy-s3/codec.js";
import type {
  ViatomAutomaticOptions,
  ViatomAutomaticConnection,
  ViatomAutomaticFrame,
  ViatomAutomaticInfo,
  ViatomAutomaticReading,
  ViatomAutomaticPolicy,
  ViatomAutomaticHooks,
} from "./types.js";
import type { ViatomS3Data, ViatomS3Streams } from "../oxy-s3/types.js";
import { createViatomDecoder, encodeViatomRequest } from "../codec.js";

/** Internal shared automatic Oxy engine. Device folders own independently audited profile/model/GATT selections. */
export function snapshotViatomAutomatic<
  P extends string,
  N extends string,
  I extends number,
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
>(
  input: ViatomAutomaticOptions<P, N>,
  policy: ViatomAutomaticPolicy<P, N, I, F>,
): ViatomAutomaticOptions<P, N> {
  if (
    !input ||
    input.profile !== policy.profile ||
    input.model !== policy.model ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function") ||
    !["echo-request", "preserve"].includes(input.responseCounter)
  )
    throw new ViatomError("input");
  const max = viatomBound(input.maxPayloadBytes ?? 8192, 38, 65535),
    expectedInfoPayload = viatomBytes(
      input.expectedInfoPayload,
      38,
      Math.min(max, 8192),
    );
  const known = decodeViatomS3Info(expectedInfoPayload);
  if (!known.serialBytes.length) throw new ViatomError("input");
  if (input.streams !== undefined) viatomS3StreamMask(input.streams);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  viatomBound(input.writePauseMs ?? 0, 0, 1000);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload,
    streams: input.streams ? { ...input.streams } : undefined,
  };
}
const equal = (
  a: readonly number[] | Uint8Array,
  b: readonly number[] | Uint8Array,
) => a.length === b.length && a.every((v, i) => v === b[i]);
/** Retained data allocations count each backing buffer once;typed signed optical views share unsigned buffers. */
function dataBytes(d: ViatomS3Data): number {
  return (
    d.raw.byteLength +
    (d.kind === "wave"
      ? d.count * 4
      : d.kind === "ppg"
        ? d.count * 9
        : d.kind === "accelerometer"
          ? d.count * 6
          : 0)
  );
}
/** Selected plaintext E1 identity plus bounded automatic17/18/19/20 feeds.
 * No SDK/auth/clock/file/measurement writes,implicit polling,heartbeat or backend installation.
 */
export function createViatomAutomatic<
  P extends string,
  N extends string,
  I extends number,
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
>(
  input: ViatomAutomaticOptions<P, N>,
  policy: ViatomAutomaticPolicy<P, N, I, F>,
  hooks?: ViatomAutomaticHooks<F>,
): ViatomAutomaticConnection<P, N, I, F> {
  const o = snapshotViatomAutomatic(input, policy),
    known = decodeViatomS3Info(o.expectedInfoPayload),
    decoder = (policy.createDecoder?.(o.maxPayloadBytes) ??
      createViatomDecoder(policy.family, o.maxPayloadBytes)) as {
      readonly bufferedBytes: number;
      readonly reset?: () => void;
      push(b: Uint8Array, channel?: string): readonly ViatomAutomaticFrame<F>[];
    },
    queue = createViatomQueue<{
      reading: ViatomAutomaticReading<F>;
      bytes: number;
    }>(o.maxBufferedFrames ?? 128),
    budget = o.maxBufferedBytes ?? 1048576;
  let info: ViatomAutomaticInfo<F> | undefined,
    infoResponse: ViatomAutomaticFrame<F> | undefined,
    lastAcknowledgedMask: number | null = null,
    retainedBytes = 0,
    received = 0,
    delivered = 0,
    discarded = 0,
    closing:
      ReturnType<ViatomAutomaticConnection<P, N, I, F>["close"]> | undefined;
  const indexes = { parameters: 0, wave: 0, ppg: 0, accelerometer: 0 };
  const clear = () => {
    discarded += queue.clear();
    retainedBytes = 0;
  };
  const pin = (frame: ViatomAutomaticFrame<F>) => {
    const next = decodeViatomS3Info(frame.decodedPayload ?? frame.payload);
    if (
      next.hardware !== known.hardware ||
      !equal(next.firmware, known.firmware) ||
      !equal(next.bootloader, known.bootloader) ||
      !equal(next.branchBytes, known.branchBytes) ||
      next.fileVersion !== known.fileVersion ||
      next.deviceType !== known.deviceType ||
      !equal(next.protocolBytes, known.protocolBytes) ||
      next.serialLengthRaw !== known.serialLengthRaw ||
      !equal(next.serialBytes, known.serialBytes)
    )
      throw new ViatomError("ownership");
    info = {
      ...next,
      family: policy.family,
      headerProfile: `${policy.family}-info38-sdk139`,
    };
    infoResponse = frame;
    return { data: structuredClone(info), frame: structuredClone(frame) };
  };
  const session = createViatomCommandSession<ViatomAutomaticFrame<F>>({
    ...o,
    device: policy.openLink ? undefined : o.device,
    openLink: policy.openLink
      ? (signal, fail) => policy.openLink!(o, signal, fail)
      : o.openLink,
    protocol: policy.gatt,
    decoder,
    transformFrame: hooks?.transformFrame,
    frameBytes: hooks?.transformFrame
      ? (frame) => frame.raw.byteLength + frame.payload.byteLength
      : undefined,
    maxPendingFrames: hooks?.maxPendingFrames,
    maxPendingBytes: hooks?.maxPendingBytes,
    sensitiveCommands: hooks?.sensitiveCommands,
    dispose: hooks?.dispose,
    encode: (command, sequence, body) =>
      hooks?.encode
        ? hooks.encode(command, sequence, body)
        : policy.encode
          ? policy.encode(command, sequence, body)
          : encodeViatomRequest(policy.family, command, sequence, body),
    matches: (f, seq) =>
      policy.matches
        ? policy.matches(f, seq, o.responseCounter)
        : o.responseCounter === "preserve" || f.sequence === seq,
    validate: (f) => {
      if (policy.validate) {
        policy.validate(f);
        return;
      }
      if (f.status !== 1)
        throw new ViatomError(
          f.status === 242 ? "access-required" : "device",
          f.status,
        );
    },
    rejectPartialWithoutRequest: false,
    onUnsolicited: (frame) => {
      if (![17, 18, 19, 20].includes(frame.command)) return false;
      const data = decodeViatomS3Data(
          frame.command as 17 | 18 | 19 | 20,
          frame.decodedPayload ?? frame.payload,
        ),
        bytes =
          frame.raw.byteLength +
          frame.payload.byteLength +
          (frame.decodedPayload?.byteLength ?? 0) +
          dataBytes(data);
      if (bytes > budget - retainedBytes) throw new ViatomError("capacity");
      const startIndex = indexes[data.kind],
        count = data.kind === "parameters" ? 1 : data.count;
      queue.push({
        bytes,
        reading: {
          kind: policy.family,
          source: o.source,
          data,
          frame,
          receivedTimeMs: frame.receivedTimeMs!,
          index: received,
          startIndex,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
          clockBasis: "host-receipt",
        },
      });
      retainedBytes += bytes;
      received++;
      indexes[data.kind] += count;
      return true;
    },
    initialize: async (exchange) => {
      if (hooks?.initialize)
        await hooks.initialize(exchange, pin, {
          signal: session.signal,
          bounded: session.bounded,
          check: session.check,
        });
      else
        pin(
          await exchange(
            policy.infoCommand ?? 225,
            undefined,
            policy.infoSequence,
          ),
        );
      if (o.streams !== undefined) {
        const mask = viatomS3StreamMask(o.streams);
        await exchange(16, Uint8Array.of(mask));
        lastAcknowledgedMask = mask;
      }
    },
  });
  session.signal.addEventListener("abort", clear, { once: true });
  if (session.signal.aborted) clear();
  return Object.freeze<ViatomAutomaticConnection<P, N, I, F>>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      session.check();
      if (!info || !infoResponse) throw new ViatomError("busy");
      return {
        family: policy.family,
        profile: o.profile,
        model: o.model,
        sdkModelId: policy.sdkModelId,
        source: o.source,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        identity: "stable-info-fields",
        lastAcknowledgedMask,
        automaticClockSync: false,
        automaticPolling: false,
        nativeContinuity: "not-established",
      };
    },
    getInfo: () =>
      session.operation(async () =>
        pin(
          await session.exchange(
            policy.infoCommand ?? 225,
            undefined,
            policy.infoSequence,
          ),
        ),
      ),
    setStreaming: (streams: ViatomS3Streams) => {
      let mask: number, snapshot: ViatomS3Streams;
      try {
        mask = viatomS3StreamMask(streams);
        snapshot = { ...streams };
      } catch (e) {
        return Promise.reject(e);
      }
      return session.operation(async () => {
        const frame = await session.exchange(16, Uint8Array.of(mask));
        lastAcknowledgedMask = mask;
        return { mask, streams: snapshot, frame };
      });
    },
    async read() {
      await session.ready;
      session.check();
      const slot = queue.shift();
      if (!slot) return null;
      retainedBytes -= slot.bytes;
      delivered++;
      return slot.reading;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      retainedBytes,
      receivedPushFrames: received,
      deliveredPushFrames: delivered,
      pendingBytes: decoder.bufferedBytes,
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return (closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false,
        discardedFrames: discarded,
        partialBytes,
      })));
    },
  });
}
