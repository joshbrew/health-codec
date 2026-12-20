import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import { viatomPc300Profiles } from "./profiles.js";
export { viatomPc300Profiles } from "./profiles.js";
import {
  createViatomPc300Decoder,
  decodeViatomPc300Data,
  decodeViatomPc300Info,
  encodeViatomPc300Request,
  pc300RequestTable,
  type ViatomPc300Request,
} from "./codec.js";
import type {
  ViatomPc300Options,
  ViatomPc300Model,
  ViatomPc300SdkModelId,
  ViatomPc300Connection,
  ViatomPc300Frame,
  ViatomPc300Data,
  ViatomPc300Info,
  ViatomPc300Identity,
  ViatomPc300NativeId,
  ViatomPc300Reading,
  ViatomPc300Reply,
} from "./types.js";
export function snapshotPc300<M extends ViatomPc300Model>(
  input: ViatomPc300Options<M>,
): ViatomPc300Options<M> {
  if (
    !input ||
    input.profile !== "pc300-sdk139" ||
    !Object.hasOwn(viatomPc300Profiles, input.model) ||
    !["ff02", "ff04"].includes(input.infoEdition) ||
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
      1,
      253,
    ),
    expectedInfoPayload = viatomBytes(input.expectedInfoPayload, 2, 253);
  decodeViatomPc300Info(expectedInfoPayload);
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
/** Three read-only identity/INFO queries at startup. Native acquisition/settings controls are explicit;all passive feeds share one bounded cursor. */
export function createViatomPc300<const M extends ViatomPc300Model>(
  input: ViatomPc300Options<M>,
): ViatomPc300Connection<M> {
  const o = snapshotPc300(input),
    decoder = createViatomPc300Decoder(),
    capacity = o.maxBufferedFrames ?? 128,
    budget = o.maxBufferedBytes ?? 1048576,
    queue = createViatomQueue<{ reading: ViatomPc300Reading; charge: number }>(
      capacity,
    ),
    operations = Object.keys(pc300RequestTable) as ViatomPc300Request[],
    setup = [
      "identity",
      "native-id",
      `info-${o.infoEdition}`,
    ] as readonly ViatomPc300Request[];
  let identity: ViatomPc300Identity | undefined,
    nativeId: ViatomPc300NativeId | undefined,
    info: ViatomPc300Info | undefined,
    selector: number | undefined,
    received = 0,
    delivered = 0,
    discarded = 0,
    queuedBytes = 0,
    ecgSamples = 0,
    ppgSamples = 0,
    closing: ReturnType<ViatomPc300Connection<M>["close"]> | undefined;
  const responses: ViatomPc300Frame[] = [];
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const pin = (f: ViatomPc300Frame) => {
    const d = decodeViatomPc300Data(f),
      expected =
        d.kind === "identity"
          ? o.expectedIdentityPayload
          : d.kind === "native-id"
            ? o.expectedNativeIdPayload
            : d.kind === "info"
              ? o.expectedInfoPayload
              : null;
    if (
      !expected ||
      expected.length !== f.payload.length ||
      f.payload.some((b, i) => b !== expected[i])
    )
      throw new ViatomError("ownership");
    if (d.kind === "identity") {
      identity = d;
      responses[0] = f;
    } else if (d.kind === "native-id") {
      nativeId = d;
      responses[1] = f;
    } else if (d.kind === "info") {
      info = d;
      responses[2] = f;
    }
  };
  type Exchange = (
    command: number,
    body?: Uint8Array,
  ) => Promise<ViatomPc300Frame>;
  const query = async (
    exchange: Exchange,
    op: ViatomPc300Request,
    value?: number,
  ) => {
    const [command, parameter] = pc300RequestTable[op];
    selector = parameter;
    try {
      return await exchange(
        command,
        value === undefined
          ? Uint8Array.of(operations.indexOf(op))
          : Uint8Array.of(operations.indexOf(op), value),
      );
    } finally {
      selector = undefined;
    }
  };
  const session = createViatomCommandSession<ViatomPc300Frame>({
    ...o,
    protocol: viatomPc300Profiles[o.model].gatt,
    decoder,
    rejectPartialWithoutRequest: false,
    matches: (f) => f.parameterRaw === selector,
    encode: (command, _seq, body) => {
      const op = operations[body[0]];
      if (!op || pc300RequestTable[op][0] !== command)
        throw new ViatomError("input");
      return encodeViatomPc300Request(
        op,
        body.length > 1 ? body[1] : undefined,
      );
    },
    validate: (f) => {
      const d = decodeViatomPc300Data(f);
      if (d.kind === "identity" || d.kind === "native-id" || d.kind === "info")
        pin(f);
    },
    onUnsolicited: (f) => {
      if (
        f.command === 255 ||
        (f.command === 64 && f.parameterRaw === 3) ||
        (f.command === 114 && f.parameterRaw === 3) ||
        f.command === 228
      )
        return false;
      const d = decodeViatomPc300Data(f),
        extra =
          d.kind === "ecg"
            ? d.sampleBytes.length +
              d.sourceWords.byteLength +
              d.counts.byteLength +
              d.centeredCounts.byteLength +
              d.values.byteLength +
              d.extensions.length
            : d.kind === "ppg"
              ? 4 * d.samples.length
              : "softwareBytes" in d
                ? d.softwareBytes.length + d.extensions.length
                : "extensions" in d
                  ? d.extensions.length
                  : 0,
        charge = f.raw.length + f.payload.length + d.raw.length + extra;
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({
        charge,
        reading: {
          kind: "pc300-data",
          source: o.source,
          index: received,
          data: d,
          frame: f,
          clock: { kind: "utc-ms", timeMs: f.receivedTimeMs! },
          clockBasis: "host-receipt",
          ...(d.kind === "ecg" ? { ecgStartIndex: ecgSamples } : {}),
          ...(d.kind === "ppg" ? { ppgStartIndex: ppgSamples } : {}),
        },
      });
      received++;
      queuedBytes += charge;
      if (d.kind === "ecg") ecgSamples += d.values.length;
      if (d.kind === "ppg") ppgSamples += d.samples.length;
      return true;
    },
    initialize: async (exchange) => {
      for (const op of setup) await query(exchange, op);
    },
  });
  session.signal.addEventListener("abort", clear, { once: true });
  const metadata = () => {
    if (!identity || !nativeId || !info) throw new ViatomError("closed");
    return {
      profile: o.profile,
      model: o.model,
      sdkModelId: viatomPc300Profiles[o.model]
        .sdkModelId as ViatomPc300SdkModelId<M>,
      infoEdition: o.infoEdition,
      deviceId: o.expectedDeviceId,
      nativeIdentity: structuredClone(identity),
      nativeId: structuredClone(nativeId),
      info: structuredClone(info),
      responses: structuredClone(responses) as [
        ViatomPc300Frame,
        ViatomPc300Frame,
        ViatomPc300Frame,
      ],
      identity: "selected-link-three-native-pins" as const,
      automaticClockSync: false as const,
      automaticPolling: false as const,
      automaticMeasurementStart: false as const,
      continuity: "not-established" as const,
    };
  };
  async function typed<K extends ViatomPc300Data["kind"]>(
    op: ViatomPc300Request,
    kind: K,
    value?: number,
  ): Promise<ViatomPc300Reply<Extract<ViatomPc300Data, { kind: K }>>> {
    const f = await query(session.exchange, op, value),
      d = decodeViatomPc300Data(f);
    if (d.kind !== kind) throw new ViatomError("device", f.parameterRaw);
    return { data: d as Extract<ViatomPc300Data, { kind: K }>, frame: f };
  }
  return Object.freeze<ViatomPc300Connection<M>>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata,
    getInfo: () =>
      session.operation(async () => {
        for (const op of setup) await query(session.exchange, op);
        return metadata();
      }),
    getBpMode: () => session.operation(() => typed("bp-mode-read", "bp-mode")),
    setBpMode(mode) {
      if (![0, 1, 2].includes(mode))
        return Promise.reject(new ViatomError("input"));
      return session.operation(() => typed("bp-mode-write", "bp-mode", mode));
    },
    getTempMode: () =>
      session.operation(() => typed("temp-mode-read", "temperature-mode")),
    setTempMode(mode) {
      if (![17, 18, 33, 34, 49, 50, 65, 66].includes(mode))
        return Promise.reject(new ViatomError("input"));
      return session.operation(() =>
        typed("temp-mode-write", "control-report", mode),
      );
    },
    getGlucometerType: () =>
      session.operation(() => typed("glucometer-type", "glucometer-type")),
    getEcgStatus: () =>
      session.operation(() => typed("ecg-status", "ecg-status")),
    startEcg: () =>
      session.operation(() => typed("ecg-start", "control-report")),
    stopEcg: () => session.operation(() => typed("ecg-stop", "control-report")),
    startBloodPressure: () =>
      session.operation(() => typed("bp-start", "control-report")),
    stopBloodPressure: () =>
      session.operation(() => typed("bp-stop", "control-report")),
    setEcgDigit(digit) {
      if (digit !== 0 && digit !== 1)
        return Promise.reject(new ViatomError("input"));
      return session.operation(() =>
        typed("ecg-digit", "control-report", digit),
      );
    },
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
      discardedFrames: discarded,
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      pendingBytes: decoder.bufferedBytes,
      retainedEcgSamples: ecgSamples,
      retainedPpgSamples: ppgSamples,
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return (closing = session.close().then((r) => ({
        ...r,
        partialBytes,
        discardedFrames: discarded,
        nativeAcquisitionStopped: false as const,
      })));
    },
  });
}
