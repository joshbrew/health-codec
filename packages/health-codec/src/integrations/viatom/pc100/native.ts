import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import { pcOximetryFffGatt } from "../pc-oximetry/gatt.js";
import {
  createViatomPc100Decoder,
  decodeViatomPc100Data,
  decodeViatomPc100Info,
  encodeViatomPc100Request,
  type ViatomPc100Request,
} from "./codec.js";
import type {
  ViatomPc100Options,
  ViatomPc100Connection,
  ViatomPc100Frame,
  ViatomPc100Data,
  ViatomPc100Info,
  ViatomPc100Identity,
  ViatomPc100NativeId,
  ViatomPc100Reading,
  ViatomPc100Reply,
} from "./types.js";
export const viatomPc100Gatt = pcOximetryFffGatt;
export function snapshotPc100(input: ViatomPc100Options): ViatomPc100Options {
  if (
    !input ||
    input.profile !== "pc100-sdk139" ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function")
  )
    throw new ViatomError("input");
  const expectedIdentityPayload = viatomBytes(
      input.expectedIdentityPayload,
      0,
      253,
    ),
    expectedNativeIdPayload = viatomBytes(
      input.expectedNativeIdPayload,
      2,
      253,
    ),
    expectedInfoPayload = viatomBytes(input.expectedInfoPayload, 3, 3);
  decodeViatomPc100Info(expectedInfoPayload);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  viatomBound(input.writePauseMs ?? 0, 0, 1000);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedIdentityPayload,
    expectedNativeIdPayload,
    expectedInfoPayload,
  };
}
/** Native identity/INFO-only start. Explicit cuff actions,shared ownership/command/framing/queue,no SDK or background poll. */
export function createViatomPc100(
  input: ViatomPc100Options,
): ViatomPc100Connection {
  const o = snapshotPc100(input),
    decoder = createViatomPc100Decoder(),
    capacity = o.maxBufferedFrames ?? 128,
    budget = o.maxBufferedBytes ?? 1048576,
    queue = createViatomQueue<{ reading: ViatomPc100Reading; charge: number }>(
      capacity,
    );
  let identity: ViatomPc100Identity | undefined,
    nativeId: ViatomPc100NativeId | undefined,
    info: ViatomPc100Info | undefined;
  const responses: ViatomPc100Frame[] = [];
  let parameter: number | undefined,
    received = 0,
    delivered = 0,
    discarded = 0,
    queuedBytes = 0,
    waves = 0,
    closing: ReturnType<ViatomPc100Connection["close"]> | undefined;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const pin = (frame: ViatomPc100Frame) => {
    const data = decodeViatomPc100Data(frame),
      expected =
        data.kind === "identity"
          ? o.expectedIdentityPayload
          : data.kind === "native-id"
            ? o.expectedNativeIdPayload
            : data.kind === "info"
              ? o.expectedInfoPayload
              : null;
    if (
      !expected ||
      expected.length !== frame.payload.length ||
      frame.payload.some((b, i) => b !== expected[i])
    )
      throw new ViatomError("ownership");
    if (data.kind === "identity") {
      identity = data;
      responses[0] = frame;
    } else if (data.kind === "native-id") {
      nativeId = data;
      responses[1] = frame;
    } else if (data.kind === "info") {
      info = data;
      responses[2] = frame;
    }
  };
  const table = {
    identity: [255, 1],
    "native-id": [255, 16],
    info: [81, undefined],
    "bp-unit": [69, 2],
    "bp-start": [64, 1],
    "bp-stop": [64, 2],
  } as const;
  type Exchange = (
    command: number,
    body?: Uint8Array,
  ) => Promise<ViatomPc100Frame>;
  const query = async (exchange: Exchange, op: ViatomPc100Request) => {
    const [command, selector] = table[op];
    parameter = selector;
    try {
      return await exchange(
        command,
        Uint8Array.of(Object.keys(table).indexOf(op)),
      );
    } finally {
      parameter = undefined;
    }
  };
  const session = createViatomCommandSession<ViatomPc100Frame>({
    ...o,
    protocol: viatomPc100Gatt,
    decoder,
    rejectPartialWithoutRequest: false,
    matches: (f) => parameter === undefined || f.parameterRaw === parameter,
    encode: (command, _seq, body) => {
      const op = Object.keys(table)[body[0]] as ViatomPc100Request;
      if (!op || table[op][0] !== command) throw new ViatomError("input");
      return encodeViatomPc100Request(op);
    },
    validate: (frame) => {
      const d = decodeViatomPc100Data(frame);
      if (d.kind === "identity" || d.kind === "native-id" || d.kind === "info")
        pin(frame);
    },
    onUnsolicited: (frame) => {
      if (
        frame.command === 255 ||
        (frame.command === 69 && frame.parameterRaw === 2)
      )
        return false;
      const data = decodeViatomPc100Data(frame);
      if (data.kind === "info") return false;
      const extra =
          data.kind === "wave"
            ? 4 * data.samples.length
            : "extensions" in data
              ? data.extensions.length
              : 0,
        charge =
          frame.raw.length + frame.payload.length + data.raw.length + extra;
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({
        charge,
        reading: {
          kind: "pc100-data",
          source: o.source,
          index: received,
          data,
          frame,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
          clockBasis: "host-receipt",
          ...(data.kind === "wave" ? { waveStartIndex: waves } : {}),
        },
      });
      received++;
      queuedBytes += charge;
      if (data.kind === "wave") waves += data.samples.length;
      return true;
    },
    initialize: async (exchange) => {
      for (const op of ["identity", "native-id", "info"] as const) {
        const frame = await query(exchange, op);
        if (decodeViatomPc100Data(frame).kind === "finger-out-report")
          throw new ViatomError("device", 81);
      }
    },
  });
  session.signal.addEventListener("abort", clear, { once: true });
  const metadata = () => {
    if (!identity || !nativeId || !info) throw new ViatomError("closed");
    return {
      profile: o.profile,
      model: "PC-100" as const,
      sdkModelId: 17 as const,
      deviceId: o.expectedDeviceId,
      identity: "selected-link-three-native-pins" as const,
      nativeIdentity: structuredClone(identity),
      nativeId: structuredClone(nativeId),
      info: structuredClone(info),
      responses: structuredClone(responses) as [
        ViatomPc100Frame,
        ViatomPc100Frame,
        ViatomPc100Frame,
      ],
      automaticClockSync: false as const,
      automaticPolling: false as const,
      automaticMeasurementStart: false as const,
      continuity: "not-established" as const,
    };
  };
  async function typed<K extends ViatomPc100Data["kind"]>(
    op: ViatomPc100Request,
    kind: K,
  ): Promise<ViatomPc100Reply<Extract<ViatomPc100Data, { kind: K }>>> {
    const frame = await query(session.exchange, op),
      data = decodeViatomPc100Data(frame);
    if (data.kind !== kind) throw new ViatomError("device", frame.parameterRaw);
    return { data: data as Extract<ViatomPc100Data, { kind: K }>, frame };
  }
  return Object.freeze<ViatomPc100Connection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata,
    getInfo: () =>
      session.operation(async () => {
        for (const op of ["identity", "native-id", "info"] as const) {
          const f = await query(session.exchange, op);
          if (decodeViatomPc100Data(f).kind === "finger-out-report")
            throw new ViatomError("device", 81);
        }
        return metadata();
      }),
    getBpUnit: () => session.operation(() => typed("bp-unit", "bp-unit")),
    startBloodPressure: () =>
      session.operation(() => typed("bp-start", "module-state")),
    stopBloodPressure: () =>
      session.operation(() => typed("bp-stop", "module-state")),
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
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      discardedFrames: discarded,
      pendingBytes: decoder.bufferedBytes,
      retainedWaveSamples: waves,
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
