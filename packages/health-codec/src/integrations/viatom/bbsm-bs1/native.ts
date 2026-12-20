import { createSource } from "../../../core/index.js";
import { ViatomError, viatomGatt } from "../types.js";
import { viatomBound } from "../codec.js";
import { viatomSdkInfoStringBytes } from "../sdk-info.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import { viatomBs1Access, isBs1ConnectionKey } from "./access.js";
import { createViatomFileTransfer } from "../file-transfer.js";
import {
  encodeBs1FileCommand,
  bs1FileDisplayName,
  bs1FileNameBody,
  bs1FileStringBytes,
  bs1OwnedFileContent,
  snapshotBs1FileName,
} from "./records.js";
import type {
  ViatomBs1FileName,
  ViatomBs1FileOptions,
} from "./record-types.js";
import {
  bs1Queries,
  createViatomBs1Decoder,
  decodeViatomBs1Data,
  encodeViatomBs1Query,
} from "./codec.js";
import type {
  ViatomBs1Reading,
  ViatomBs1Options,
  ViatomBs1Connection,
  ViatomBs1Frame,
  ViatomBs1QueryData,
} from "./types.js";
export const viatomBs1Gatt = viatomGatt.oxy2;
/** Full native failure retained for explicit queries; generic/server errors remain sanitized. */
export class ViatomBs1QueryError extends ViatomError {
  constructor(readonly response: ViatomBs1Reading) {
    super(response.data.kind === "response-error" ? "device" : "format");
  }
}
export function snapshotBs1(input: ViatomBs1Options): ViatomBs1Options {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Reflect.ownKeys(input).some((k) => !isBs1ConnectionKey(k)) ||
    input.profile !== "bbsm-bs1-sdk139-plaintext-readonly" ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function")
  )
    throw new ViatomError("input");
  viatomBound(input.maxPayloadBytes ?? 8192, 1, 65535);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  viatomBound(input.maxFiles ?? 255, 1, 255);
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
  };
}
/** Selected plaintext BS1 source; subscribing causes no writes. Explicit one-shot reads and bounded unsolicited FIFO. */
export function createViatomBs1(input: ViatomBs1Options): ViatomBs1Connection {
  const o = snapshotBs1(input),
    max = o.maxPayloadBytes ?? 8192,
    capacity = o.maxBufferedFrames ?? 128,
    budget = o.maxBufferedBytes ?? 1048576,
    decoder = createViatomBs1Decoder(max),
    queue = createViatomQueue<{ reading: ViatomBs1Reading; charge: number }>(
      capacity,
    );
  let received = 0,
    delivered = 0,
    discarded = 0,
    queuedBytes = 0,
    closing: ReturnType<ViatomBs1Connection["close"]> | undefined;
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const record = (frame: ViatomBs1Frame): ViatomBs1Reading => ({
    kind: "bbsm-bs1-data",
    source: o.source,
    index: received++,
    frame,
    data: decodeViatomBs1Data(frame, o.maxFiles ?? 255),
    clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
    clockBasis: "host-receipt",
  });
  function arrayBytes(v: unknown): number {
    if (ArrayBuffer.isView(v)) return v.byteLength;
    return v && typeof v === "object"
      ? Object.values(v).reduce<number>((n, x) => n + arrayBytes(x), 0)
      : 0;
  }
  const session = createViatomCommandSession<ViatomBs1Frame>({
    ...o,
    protocol: viatomBs1Gatt,
    decoder,
    rejectPartialWithoutRequest: false,
    sensitiveCommands: [255],
    encode: (command, seq, body) => {
      if ([242, 243, 244].includes(command))
        return encodeBs1FileCommand(command, body, seq);
      const key = (
        Object.keys(bs1Queries) as (keyof ViatomBs1QueryData)[]
      ).find((k) => bs1Queries[k].command === command);
      if (!key) throw new ViatomError("unsupported");
      return encodeViatomBs1Query(key, seq);
    },
    // Source dispatcher correlates by command, not echoed counter. One operation owns the selected link.
    matches: () => true,
    validate: () => {},
    initialize: async () => {},
    onUnsolicited: (frame) => {
      if (frame.command === 255) {
        frame.raw.fill(0);
        frame.payload.fill(0);
        throw new ViatomError("access-required");
      }
      const reading = record(frame),
        charge =
          frame.raw.byteLength +
          frame.payload.byteLength +
          arrayBytes(reading.data) +
          (reading.data.kind === "info"
            ? viatomSdkInfoStringBytes(reading.data)
            : bs1FileStringBytes(reading.data));
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError("capacity");
      queue.push({ reading, charge });
      queuedBytes += charge;
      return true;
    },
  });
  session.signal.addEventListener("abort", clear, { once: true });
  const take = () => {
    const slot = queue.shift();
    if (!slot) return null;
    queuedBytes -= slot.charge;
    delivered++;
    return slot.reading;
  };
  const query = <K extends keyof ViatomBs1QueryData>(key: K) =>
    session.operation(async () => {
      const p = bs1Queries[key],
        r = record(await session.exchange(p.command));
      if (r.data.kind !== p.kind) throw new ViatomBs1QueryError(r);
      delivered++;
      return r as ViatomBs1Reading<ViatomBs1QueryData[K]>;
    });
  const transfer = createViatomFileTransfer<
    "bbsm-bs1",
    ViatomBs1Frame,
    ViatomBs1FileName
  >(session, o.source, "bbsm-bs1", {
    encodeName: bs1FileNameBody,
    displayName: bs1FileDisplayName,
    exchange: async (command, body) => {
      const f = await session.exchange(command, body);
      if (f.packageTypeRaw !== 1 || (command === 242 && f.payload.length < 4))
        throw new ViatomBs1QueryError(record(f));
      received++;
      delivered++;
      return f;
    },
  });
  const readFile = async (
    name: ViatomBs1FileName,
    options?: ViatomBs1FileOptions,
  ) => transfer.readFile(snapshotBs1FileName(name), options);
  return Object.freeze<ViatomBs1Connection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    getInfo: () => query("info"),
    getBattery: () => query("battery"),
    getConfig: () => query("config"),
    getRtData: () => query("realtime"),
    getFileList: () => query("file-list"),
    readFile,
    async readFileContent(name, options) {
      const download = await readFile(name, options);
      return {
        download,
        data: bs1OwnedFileContent(download.name, download.bytes),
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
      const out: ViatomBs1Reading[] = [];
      while (out.length < count) {
        const r = take();
        if (!r) break;
        out.push(r);
      }
      return out;
    },
    metadata: () => ({
      profile: o.profile,
      model: "BBSM BS1",
      sdkModelId: 185,
      deviceId: o.expectedDeviceId,
      identity: "selected-link-no-native-identity",
      payloadMode: "explicit-plaintext",
      security: viatomBs1Access,
      mode: "readonly-passive-setup",
      automaticClockSync: false,
      automaticPolling: false,
      maxPayloadBytes: max,
      maxBufferedFrames: capacity,
      maxBufferedBytes: budget,
      maxFiles: o.maxFiles ?? 255,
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
