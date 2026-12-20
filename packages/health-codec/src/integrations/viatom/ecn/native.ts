import { createSource } from "../../../core/index.js";
import { ViatomError, viatomGatt, type ViatomFrame } from "../types.js";
import { viatomBound } from "../codec.js";
import { createViatomRequestSession } from "../request-session.js";
import { createViatomFileTransfer } from "../file-transfer.js";
import { createViatomQueue } from "../bounded-queue.js";
import {
  decodeViatomEcnState,
  decodeViatomEcnLive,
  decodeViatomEcnDiagnosis,
  decodeViatomEcnFileList,
  encodeViatomEcnFileName,
} from "./codec.js";
import type {
  ViatomEcnOptions,
  ViatomEcnConnection,
  ViatomEcnState,
  ViatomEcnStreamOptions,
  ViatomEcnStreamConnection,
  ViatomEcnControlReceipt,
  ViatomEcnControls,
  ViatomEcnLiveReading,
} from "./types.js";
export const viatomEcnGatt = viatomGatt.oxy;
type Options = ViatomEcnOptions | ViatomEcnStreamOptions;
/** Snapshot routing/startup policy before opening. Demand and explicit push remain mutually exclusive contracts. */
export function snapshotEcnOptions<O extends Options>(input: O): O {
  if (
    !input ||
    !["ecn-sdk139-demand", "ecn-sdk139-stream"].includes(input.profile) ||
    !["echo-request", "preserve"].includes(input.responseCounter) ||
    [
      "family",
      "model",
      "expectedSerial",
      "expectedInfoPayload",
      "decode",
      "calibration",
    ].some((k) => Object.hasOwn(input, k))
  )
    throw new ViatomError("input");
  if (
    input.profile === "ecn-sdk139-demand" &&
    ["startup", "maxQueuedPackets", "maxQueuedBytes"].some((k) =>
      Object.hasOwn(input, k),
    )
  )
    throw new ViatomError("input");
  if (input.profile === "ecn-sdk139-stream") {
    const start = input.startup;
    if (
      start !== undefined &&
      (!start ||
        typeof start !== "object" ||
        !Object.keys(start).length ||
        Object.entries(start).some(
          ([k, v]) => !["realtime", "collection"].includes(k) || v !== true,
        ))
    )
      throw new ViatomError("input");
    viatomBound(input.maxQueuedPackets ?? 32, 1, 4096);
    viatomBound(input.maxQueuedBytes ?? 1048576, 1, 67108864);
  }
  return {
    ...input,
    ...(input.profile === "ecn-sdk139-stream" && input.startup
      ? { startup: { ...input.startup } }
      : {}),
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
  };
}
/** One native engine for demand and push: canonical A5/CRC/lease/command/file/close primitives. */
function createEcnSession(input: Options) {
  const o = snapshotEcnOptions(input),
    stream = o.profile === "ecn-sdk139-stream",
    maxPackets = stream ? (o.maxQueuedPackets ?? 32) : 1,
    maxBytes = stream ? (o.maxQueuedBytes ?? 1048576) : 1;
  const queue = stream
    ? createViatomQueue<{ reading: ViatomEcnLiveReading; charge: number }>(
        maxPackets,
      )
    : undefined;
  let polls = 0,
    index = 0,
    pushedPackets = 0,
    deliveredPackets = 0,
    queuedBytes = 0,
    discardedPackets = 0,
    startupState: ViatomEcnState | undefined,
    startupResponse: ViatomFrame | undefined;
  let realtime: ViatomEcnControlReceipt | null = null,
    collection: ViatomEcnControlReceipt | null = null;
  const controls = (): ViatomEcnControls =>
    structuredClone({ realtime, collection });
  const clear = () => {
    discardedPackets += queue?.clear() ?? 0;
    queuedBytes = 0;
  };
  function reading<T, K extends string>(kind: K, data: T, frame: ViatomFrame) {
    return {
      kind,
      source: o.source,
      index: index++,
      data,
      frame,
      clock: { kind: "utc-ms" as const, timeMs: frame.receivedTimeMs! },
      clockBasis: "host-receipt" as const,
    };
  }
  async function control<C extends 1 | 2 | 4 | 5>(
    exchange: ReturnType<typeof createViatomRequestSession>["exchange"],
    command: C,
  ) {
    const names = {
      1: "start-rt-data",
      2: "stop-rt-data",
      4: "start-collect",
      5: "stop-collect",
    } as const;
    const frame = await exchange(command),
      receipt: ViatomEcnControlReceipt<(typeof names)[C]> = {
        kind: "ecn-control",
        source: o.source,
        control: names[command],
        acknowledgement: "native-status-1",
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
        clockBasis: "host-receipt",
      };
    if (command <= 2) realtime = structuredClone(receipt);
    else collection = structuredClone(receipt);
    return receipt;
  }
  const onPush = (frame: ViatomFrame) => {
    if (frame.command !== 6 && frame.command !== 8) return false;
    if (frame.status !== 1) throw new ViatomError("device", frame.status);
    // Raw envelope, payload copy and the decoded snapshot have separate backing stores.
    const charge = frame.raw.length + 2 * frame.payload.length;
    if (queue!.size >= maxPackets || charge > maxBytes - queuedBytes)
      throw new ViatomError("capacity");
    const data = decodeViatomEcnLive(frame.payload, o.maxPayloadBytes),
      r = reading(
        frame.command === 6 ? "ecn-live" : "ecn-collect",
        data,
        frame,
      );
    queue!.push({ reading: r, charge });
    queuedBytes += charge;
    pushedPackets++;
    return true;
  };
  const session = createViatomRequestSession(
    {
      ...o,
      family: "ecn",
      responseStatus: 1,
      initialize: async (exchange) => {
        const frame = await exchange(3);
        startupState = decodeViatomEcnState(frame.payload, o.maxPayloadBytes);
        startupResponse = frame;
        if (o.profile === "ecn-sdk139-stream") {
          if (o.startup?.realtime) await control(exchange, 1);
          if (o.startup?.collection) await control(exchange, 4);
        }
      },
    },
    stream ? onPush : undefined,
  );
  session.signal.addEventListener("abort", clear, { once: true });
  const transfer = createViatomFileTransfer(session, o.source, "ecn", {
    sizeReplyBytes: 4,
    encodeName: encodeViatomEcnFileName,
  });
  function query<T, K extends string>(
    command: number,
    kind: K,
    decode: (bytes: Uint8Array) => T,
  ) {
    return session.operation(async () => {
      const frame = await session.exchange(command),
        data = decode(frame.payload);
      polls++;
      return reading(kind, data, frame);
    });
  }
  const tools = {
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!startupState || !startupResponse) throw new ViatomError("closed");
      return {
        family: "ecn" as const,
        model: "ECN" as const,
        sdkModelId: 110 as const,
        profile: o.profile,
        deviceId: o.expectedDeviceId,
        identity: "selected-link-no-native-serial" as const,
        mode: stream
          ? ("explicit-push-control" as const)
          : ("readonly-demand" as const),
        responseCounter: o.responseCounter,
        startupState: structuredClone(startupState),
        startupResponse: structuredClone(startupResponse),
        ...(stream ? { controls: controls() } : {}),
      };
    },
    getState: () =>
      query(3, "ecn-state", (b) => decodeViatomEcnState(b, o.maxPayloadBytes)),
    getDiagnosisResult: () =>
      query(7, "ecn-diagnosis", (b) =>
        decodeViatomEcnDiagnosis(b, o.maxPayloadBytes),
      ),
    listFiles: () =>
      session.operation(async () => {
        const raw = await session.exchange(241);
        return {
          source: o.source,
          family: "ecn" as const,
          files: decodeViatomEcnFileList(raw.payload),
          raw,
        };
      }),
    readFile: transfer.readFile,
  };
  let closing:
    | Promise<
        Awaited<ReturnType<typeof session.close>> & {
          nativeAcquisitionStopped: false;
          fileReadClosed: boolean | null;
          controls?: ViatomEcnControls;
          discardedPackets?: number;
        }
      >
    | undefined;
  const close = () => {
    if (closing) return closing;
    clear();
    return (closing = session.close().then((r) => ({
      ...r,
      nativeAcquisitionStopped: false as const,
      fileReadClosed: transfer.fileReadClosed(),
      ...(stream ? { controls: controls(), discardedPackets } : {}),
    })));
  };
  const stats = () => ({
    ...session.stats(),
    polls,
    ...(stream
      ? {
          pushedPackets,
          deliveredPackets,
          queuedPackets: queue!.size,
          queuedBytes,
          discardedPackets,
        }
      : {}),
  });
  return {
    tools,
    close,
    stats,
    demand: () =>
      query(6, "ecn-live", (b) => decodeViatomEcnLive(b, o.maxPayloadBytes)),
    collect: () =>
      query(8, "ecn-collect", (b) => decodeViatomEcnLive(b, o.maxPayloadBytes)),
    pull: () =>
      session.operation(async () => {
        const next = queue!.shift();
        if (!next) return null;
        queuedBytes -= next.charge;
        deliveredPackets++;
        return next.reading;
      }),
    control: <C extends 1 | 2 | 4 | 5>(command: C) =>
      session.operation(() => control(session.exchange, command)),
  };
}
/** Read-only ECN110 demand facade. Startup state03 only; no acquisition controls or background task. */
export function createViatomEcn(input: ViatomEcnOptions): ViatomEcnConnection {
  if (input?.profile !== "ecn-sdk139-demand") throw new ViatomError("input");
  const c = createEcnSession(input);
  return Object.freeze({
    ...c.tools,
    get closed() {
      return c.tools.closed;
    },
    read: c.demand,
    getCollectData: c.collect,
    stats: c.stats,
    close: c.close,
  }) as ViatomEcnConnection;
}
/** Explicit ECN110 push/control facade; start writes only by startup opt-in or named control methods. */
export function createViatomEcnStream(
  input: ViatomEcnStreamOptions,
): ViatomEcnStreamConnection {
  if (input?.profile !== "ecn-sdk139-stream") throw new ViatomError("input");
  const c = createEcnSession(input);
  return Object.freeze({
    ...c.tools,
    get closed() {
      return c.tools.closed;
    },
    read: c.pull,
    startRtData: () => c.control(1),
    stopRtData: () => c.control(2),
    startCollect: () => c.control(4),
    stopCollect: () => c.control(5),
    stats: c.stats,
    close: c.close,
  }) as ViatomEcnStreamConnection;
}
