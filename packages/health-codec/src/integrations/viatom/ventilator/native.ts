import { createSource } from "../../../core/index.js";
import { ViatomError, viatomGatt } from "../types.js";
import { viatomBound } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import {
  createViatomVentilatorDecoder,
  encodeViatomVentilatorQuery,
  decodeViatomVentilatorData,
} from "./codec.js";
import {
  viatomVentilatorModels,
  type ViatomVentilatorOptions,
  type ViatomVentilatorModel,
  type ViatomVentilatorConnection,
  type ViatomVentilatorFrame,
  type ViatomVentilatorReading,
} from "./types.js";
import {
  ventilatorQueries,
  ventilatorMetadataStringBytes,
} from "./metadata.js";
import type { ViatomVentilatorQueryData } from "./metadata-types.js";
import { createViatomFileTransfer } from "../file-transfer.js";
import {
  ventilatorListBody,
  ventilatorFileName,
  encodeVentilatorFileCommand,
  decodeViatomVentilatorStatistics,
} from "./records.js";
import type { ViatomVentilatorRecordList } from "./record-types.js";
import { viatomVentilatorAccess, isVentilatorConnectionKey } from "./access.js";
export const viatomVentilatorGatt = viatomGatt.oxy;
/** Native source response retained on the explicit query error;generic failures use the existing sanitized envelope. */
export class ViatomVentilatorQueryError extends ViatomError {
  constructor(readonly response: ViatomVentilatorReading) {
    super(response.data.kind === "response-error" ? "device" : "format");
  }
}
export function snapshotVentilator<M extends ViatomVentilatorModel>(
  input: ViatomVentilatorOptions<M>,
): ViatomVentilatorOptions<M> {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Reflect.ownKeys(input).some((k) => !isVentilatorConnectionKey(k)) ||
    input.profile !== "ventilator-sdk139-plaintext-readonly" ||
    !Object.hasOwn(viatomVentilatorModels, input.model) ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function")
  )
    throw new ViatomError("input");
  viatomBound(input.maxPayloadBytes ?? 8192, 1, 65535);
  viatomBound(input.maxSamples ?? 4096, 1, 16384);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  viatomBound(input.maxRecords ?? 4096, 1, 6553);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
  };
}
/** Selected plaintext read-only metadata/settings/telemetry plus passive complete events/raw waves. */
export function createViatomVentilator<const M extends ViatomVentilatorModel>(
  input: ViatomVentilatorOptions<M>,
): ViatomVentilatorConnection<M> {
  const o = snapshotVentilator(input),
    max = o.maxPayloadBytes ?? 8192,
    samples = o.maxSamples ?? 4096,
    capacity = o.maxBufferedFrames ?? 128,
    budget = o.maxBufferedBytes ?? 1048576,
    maxRecords = o.maxRecords ?? 4096,
    decoder = createViatomVentilatorDecoder(max),
    queue = createViatomQueue<{
      reading: ViatomVentilatorReading;
      charge: number;
    }>(capacity);
  let received = 0,
    delivered = 0,
    discarded = 0,
    queuedBytes = 0,
    closing: ReturnType<ViatomVentilatorConnection<M>["close"]> | undefined;
  const clear = () => {
      discarded += queue.clear();
      queuedBytes = 0;
    },
    record = (frame: ViatomVentilatorFrame): ViatomVentilatorReading => ({
      kind: "ventilator-data",
      source: o.source,
      index: received++,
      frame,
      data: decodeViatomVentilatorData(frame, samples, maxRecords),
      clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
      clockBasis: "host-receipt",
    });
  // Every data-owned array is accounted without flattening/copying waveform samples.
  function arrayBytes(value: unknown): number {
    if (ArrayBuffer.isView(value)) return value.byteLength;
    if (value && typeof value === "object")
      return Object.values(value).reduce<number>(
        (n, v) => n + arrayBytes(v),
        0,
      );
    return 0;
  }
  const session = createViatomCommandSession<ViatomVentilatorFrame>({
    ...o,
    protocol: viatomVentilatorGatt,
    decoder,
    rejectPartialWithoutRequest: false,
    encode: (command, seq, body) => {
      if ([49, 50, 51, 52].includes(command))
        return encodeVentilatorFileCommand(command, body, seq);
      const key = (
        Object.keys(ventilatorQueries) as (keyof ViatomVentilatorQueryData)[]
      ).find((k) => ventilatorQueries[k].command === command);
      if (!key) throw new ViatomError("unsupported");
      return encodeViatomVentilatorQuery(key, seq);
    },
    matches: () => true,
    validate: () => {},
    initialize: async () => {},
    onUnsolicited: (frame) => {
      if ([1, 2, 255].includes(frame.command)) {
        frame.raw.fill(0);
        frame.payload.fill(0);
        throw new ViatomError("access-required");
      }
      const r = record(frame),
        charge =
          frame.raw.byteLength +
          frame.payload.byteLength +
          arrayBytes(r.data) +
          ventilatorMetadataStringBytes(r.data);
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({ reading: r, charge });
      queuedBytes += charge;
      return true;
    },
  });
  session.signal.addEventListener("abort", clear, { once: true });
  const take = () => {
    const r = queue.shift();
    if (!r) return null;
    queuedBytes -= r.charge;
    delivered++;
    return r.reading;
  };
  const query = <K extends keyof ViatomVentilatorQueryData>(key: K) =>
    session.operation(async () => {
      const policy = ventilatorQueries[key];
      const r = record(await session.exchange(policy.command));
      if (r.data.kind !== policy.kind) throw new ViatomVentilatorQueryError(r);
      delivered++;
      return r as ViatomVentilatorReading<ViatomVentilatorQueryData[K]>;
    });
  const transfer = createViatomFileTransfer(session, o.source, "ventilator", {
    commands: [50, 51, 52],
    encodeName: ventilatorFileName,
    exchange: async (command, body) => {
      const frame = await session.exchange(command, body);
      // The owned decoder already validated framing/CRC. Do not re-copy every
      // successful data chunk into a throwaway reading before the single file copy.
      if (
        frame.packageTypeRaw !== 1 ||
        (command === 50 && frame.payload.length < 4)
      )
        throw new ViatomVentilatorQueryError(record(frame));
      received++;
      delivered++;
      return frame;
    },
  });
  return Object.freeze<ViatomVentilatorConnection<M>>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    getRtParam: () => query("rt-param"),
    getRtState: () => query("rt-state"),
    getInfo: () => query("info"),
    getVersionInfo: () => query("version-info"),
    getSystemSetting: () => query("system-setting"),
    getMeasureSetting: () => query("measure-setting"),
    getVentilationSetting: () => query("ventilation-setting"),
    getWarningSetting: () => query("warning-setting"),
    getFileList(request) {
      const body = ventilatorListBody(request);
      return session.operation(async () => {
        const r = record(await session.exchange(49, body));
        if (r.data.kind !== "record-list")
          throw new ViatomVentilatorQueryError(r);
        delivered++;
        return r as ViatomVentilatorReading<ViatomVentilatorRecordList>;
      });
    },
    readFile: transfer.readFile,
    async readStatisticsFile(name, options) {
      const download = await transfer.readFile(name, options);
      return {
        download,
        data: decodeViatomVentilatorStatistics(
          download.bytes,
          Math.max(314, options?.maxBytes ?? 4194304),
        ),
      };
    },
    async read() {
      await session.ready;
      session.check();
      return take();
    },
    async readBatch(limit = 64) {
      const count = viatomBound(limit, 1, 256);
      await session.ready;
      session.check();
      const out: ViatomVentilatorReading[] = [];
      while (out.length < count) {
        const r = take();
        if (!r) break;
        out.push(r);
      }
      return out;
    },
    metadata: () => ({
      profile: o.profile,
      model: o.model,
      sdkModelId: viatomVentilatorModels[o.model],
      deviceId: o.expectedDeviceId,
      identity: "selected-link-no-native-identity",
      payloadMode: "explicit-plaintext",
      security: viatomVentilatorAccess,
      mode: "readonly-passive-setup",
      pressureUnit: "device-setting-required",
      automaticClockSync: false,
      automaticPolling: false,
      maxPayloadBytes: max,
      maxSamples: samples,
      maxBufferedFrames: capacity,
      maxBufferedBytes: budget,
      maxRecords,
      fileReadClosed: transfer.fileReadClosed(),
    }),
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      queuedBytes,
      pendingBytes: decoder.bufferedBytes,
      receivedRecords: received,
      deliveredRecords: delivered,
      discardedRecords: discarded,
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return (closing = session.close().then((r) => ({
        ...r,
        discardedRecords: discarded,
        partialBytes,
        nativeAcquisitionStopped: false as const,
      })));
    },
  });
}
