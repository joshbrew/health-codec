import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomCommandSession } from "../command-session.js";
import { createViatomQueue } from "../bounded-queue.js";
import { createViatomHeartbeat } from "../owned-heartbeat.js";
import {
  createViatomPc68Decoder,
  encodeViatomPc68Request,
  decodeViatomPc68Data,
  decodeViatomPc68Calendar,
  type ViatomPc68Request,
} from "./codec.js";
import type {
  ViatomPc68Options,
  ViatomPc68Connection,
  ViatomPc68Frame,
  ViatomPc68Reading,
  ViatomPc68Info,
  ViatomPc68Data,
  ViatomPc68Reply,
  ViatomPc68TransferOptions,
  ViatomPc68FileEntry,
  ViatomPc68FileList,
  ViatomPc68FileDownload,
} from "./types.js";
export const viatomPc68Gatt = Object.freeze({
  service: "0000ffb0-0000-1000-8000-00805f9b34fb",
  command: "0000ffb2-0000-1000-8000-00805f9b34fb",
  response: "0000ffb2-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536,
});
export function snapshotPc68(input: ViatomPc68Options): ViatomPc68Options {
  if (
    !input ||
    input.profile !== "pc68-sdk139" ||
    input.model !== "PC-68B" ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function")
  )
    throw new ViatomError("input");
  const info = viatomBytes(input.expectedInfoPayload, 3, 253),
    serial = viatomBytes(input.expectedSerialPayload, 1, 253);
  if (
    input.streams !== undefined &&
    (!input.streams ||
      typeof input.streams !== "object" ||
      Array.isArray(input.streams) ||
      !Object.keys(input.streams).length ||
      Object.entries(input.streams).some(
        ([k, v]) =>
          !["parameters", "wave"].includes(k) || typeof v !== "boolean",
      ))
  )
    throw new ViatomError("input");
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  viatomBound(input.writePauseMs ?? 0, 0, 1000);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  if (input.heartbeatIntervalMs !== undefined)
    viatomBound(input.heartbeatIntervalMs, 1000, 60000);
  return {
    ...input,
    expectedInfoPayload: info,
    expectedSerialPayload: serial,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    streams: input.streams ? { ...input.streams } : undefined,
  };
}
export function pc68TransferPolicy(o: ViatomPc68TransferOptions = {}) {
  if (!o || typeof o !== "object" || Array.isArray(o))
    throw new ViatomError("input");
  return {
    ...o,
    maxBytes: viatomBound(o.maxBytes ?? 4194304, 1, 67108864),
    maxWireBytes: viatomBound(o.maxWireBytes ?? 8388608, 1, 67108864),
    maxFrames: viatomBound(o.maxFrames ?? 8192, 1, 65536),
    timeoutMs: viatomBound(o.timeoutMs ?? 120000, 1, 3600000),
  };
}
const equal = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((v, i) => v === b[i]);
const operations: Record<number, ViatomPc68Request> = {
  0xf001: "info",
  0xf002: "serial",
  0x0f04: "parameters",
  0x0f05: "wave",
  0x0f06: "time",
  0x0f0c: "config",
  0x0f00: "heartbeat",
  0x0f0a: "files",
};
type Transfer = {
  kind: "list" | "file";
  index: number;
  policy: ReturnType<typeof pc68TransferPolicy>;
  maxEntries: number;
  header?: ViatomPc68Frame;
  declared?: number;
  entries: ViatomPc68FileEntry[];
  frames: ViatomPc68Frame[];
  wireBytes: number;
  payloadBytes: number;
  bytes?: Uint8Array;
  position: number;
  done: boolean;
  resolve: (result: ViatomPc68FileList | ViatomPc68FileDownload) => void;
  reject: (error: unknown) => void;
};
/** Pinned selected live/query/history route over shared command/GATT ownership. No SDK auto clock sync or delete/config write. */
export function createViatomPc68(
  input: ViatomPc68Options,
): ViatomPc68Connection {
  const o = snapshotPc68(input),
    decoder = createViatomPc68Decoder(),
    queue = createViatomQueue<ViatomPc68Reading>(o.maxBufferedFrames ?? 128);
  let info: ViatomPc68Info | undefined,
    infoResponse: ViatomPc68Frame | undefined,
    serialResponse: ViatomPc68Frame | undefined,
    index = 0,
    received = 0,
    delivered = 0,
    waves = 0,
    active: Transfer | undefined,
    closing: ReturnType<ViatomPc68Connection["close"]> | undefined;
  const pin = (frame: ViatomPc68Frame) => {
    const data = decodeViatomPc68Data(frame);
    if (data.kind === "info") {
      if (!equal(data.raw, o.expectedInfoPayload))
        throw new ViatomError("ownership");
      info = data;
      infoResponse = frame;
    } else if (data.kind === "serial") {
      if (!equal(data.raw, o.expectedSerialPayload))
        throw new ViatomError("ownership");
      serialResponse = frame;
    } else throw new ViatomError("format");
    return { data: structuredClone(data), frame: structuredClone(frame) };
  };
  const transferFrame = (frame: ViatomPc68Frame) => {
    const t = active;
    if (!t || t.done) throw new ViatomError("ownership");
    if (
      t.frames.length >= t.policy.maxFrames ||
      t.wireBytes + frame.raw.length > t.policy.maxWireBytes
    )
      throw new ViatomError("capacity");
    t.frames.push(frame);
    t.wireBytes += frame.raw.length;
    t.payloadBytes += frame.payload.length;
    const b = frame.payload;
    if (t.kind === "list") {
      if (frame.command !== 0x0f0a || b.length < 4)
        throw new ViatomError("format");
      const n = (b[0] << 8) | b[1];
      if (n === 65535) {
        if (t.header) throw new ViatomError("ownership");
        t.header = frame;
        t.declared = (b[2] << 8) | b[3];
        if (t.declared > t.maxEntries) throw new ViatomError("capacity");
      } else {
        if (!t.header || n !== t.entries.length || n >= t.declared!)
          throw new ViatomError("ownership");
        if (b.length < 9) throw new ViatomError("format");
        t.entries.push({
          index: n,
          calendar: decodeViatomPc68Calendar(b.slice(2)),
          frame,
        });
      }
      if (t.payloadBytes > t.policy.maxBytes) throw new ViatomError("capacity");
      if (t.header && t.entries.length === t.declared) {
        t.done = true;
        t.resolve({
          source: o.source,
          requestRaw: encodeViatomPc68Request("files", 65535),
          header: t.header,
          declaredEntries: t.declared,
          entries: t.entries,
          receivedWireBytes: t.wireBytes,
          complete: true,
          completion: "declared-contiguous-index-count",
          integrity: "frame-crc-only",
          snapshot: "not-established",
        });
      }
    } else {
      if (frame.command === 0x0f0a) {
        if (t.header) throw new ViatomError("ownership");
        if (b.length < 4) throw new ViatomError("format");
        const d = new DataView(b.buffer, b.byteOffset, b.byteLength),
          samples = d.getUint32(b.length - 4, false),
          bytes = samples * 2;
        if (bytes > t.policy.maxBytes) throw new ViatomError("capacity");
        t.header = frame;
        t.declared = samples;
        t.bytes = new Uint8Array(bytes);
      } else {
        if (!t.header || !t.bytes) throw new ViatomError("ownership");
        if (!b.length) throw new ViatomError("format");
        if (t.position + b.length > t.bytes.length)
          throw new ViatomError("capacity");
        t.bytes.set(b, t.position);
        t.position += b.length;
      }
      if (t.header && t.bytes && t.position === t.bytes.length) {
        t.done = true;
        t.resolve({
          source: o.source,
          requestedIndex: t.index,
          requestRaw: encodeViatomPc68Request("files", t.index),
          header: t.header,
          declaredSamples: t.declared!,
          sdkDeclaredSamplesSigned: t.declared! | 0,
          bytes: t.bytes,
          frames: t.frames,
          receivedWireBytes: t.wireBytes,
          complete: true,
          completion: "declared-byte-count",
          integrity: "frame-crc-only",
          association: "caller-selected-directory-index",
          snapshot: "not-established",
        });
      }
    }
  };
  const session = createViatomCommandSession<ViatomPc68Frame>({
    ...o,
    protocol: viatomPc68Gatt,
    decoder,
    rejectPartialWithoutRequest: false,
    matches: () => true,
    validate: (frame) => {
      decodeViatomPc68Data(frame);
    },
    encode: (command, _seq, body) => {
      const op = operations[command];
      if (!op) throw new ViatomError("input");
      return encodeViatomPc68Request(
        op,
        op === "files"
          ? (body[0] << 8) | body[1]
          : op === "heartbeat"
            ? body[0]
            : op === "parameters" || op === "wave"
              ? !!body[0]
              : undefined,
      );
    },
    onUnsolicited: (frame) => {
      if (frame.command === 0x0f0a || frame.command === 0x0f0b) {
        transferFrame(frame);
        return true;
      }
      if (
        [0xf001, 0xf002, 0x0f04, 0x0f05, 0x0f06, 0x0f0c].includes(frame.command)
      )
        return false;
      if (frame.command === 0xf0ff) throw new ViatomError("unsupported");
      const data = decodeViatomPc68Data(frame),
        r: ViatomPc68Reading = {
          kind: "pc68-data",
          source: o.source,
          index: index++,
          data,
          frame,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs! },
          clockBasis: "host-receipt",
          ...(data.kind === "wave" ? { waveStartIndex: waves } : {}),
        };
      queue.push(r);
      if (data.kind === "wave") waves += data.samples.length;
      received++;
      return true;
    },
    initialize: async (exchange) => {
      pin(await exchange(0xf002));
      pin(await exchange(0xf001));
      if (o.streams?.parameters !== undefined)
        await exchange(0x0f04, Uint8Array.of(o.streams.parameters ? 1 : 0));
      if (o.streams?.wave !== undefined)
        await exchange(0x0f05, Uint8Array.of(o.streams.wave ? 1 : 0));
    },
  });
  const abortTransfer = () => {
    let error: unknown = new ViatomError("closed");
    try {
      session.check();
    } catch (e) {
      error = e;
    }
    active?.reject(error);
  };
  session.signal.addEventListener("abort", abortTransfer, { once: true });
  async function reply<K extends ViatomPc68Data["kind"]>(
    command: number,
    kind: K,
    body?: Uint8Array,
  ): Promise<ViatomPc68Reply<Extract<ViatomPc68Data, { kind: K }>>> {
    const frame = await session.exchange(command, body),
      data = decodeViatomPc68Data(frame);
    if (data.kind !== kind) throw new ViatomError("format");
    return { data: data as Extract<ViatomPc68Data, { kind: K }>, frame };
  }
  const heartbeat = createViatomHeartbeat({
    ready: session.ready,
    signal: session.signal,
    intervalMs: o.heartbeatIntervalMs,
    closed: () => session.closed,
    run: () =>
      session.operation(() => reply(0x0f00, "heartbeat", Uint8Array.of(5))),
    fail: session.fail,
  });
  const transfer = (
    kind: "list" | "file",
    selectedIndex: number,
    options: ViatomPc68TransferOptions = {},
    maxEntries = 0,
  ) => {
    const policy = pc68TransferPolicy(options);
    return session.operation(
      () =>
        session.bounded(async () => {
          let resolve!: (
              v: ViatomPc68FileList | ViatomPc68FileDownload,
            ) => void,
            reject!: (e: unknown) => void;
          const result = new Promise<
            ViatomPc68FileList | ViatomPc68FileDownload
          >((a, b) => {
            resolve = a;
            reject = b;
          });
          void result.catch(() => {});
          active = {
            kind,
            index: selectedIndex,
            policy,
            maxEntries,
            entries: [],
            frames: [],
            wireBytes: 0,
            payloadBytes: 0,
            position: 0,
            done: false,
            resolve,
            reject,
          };
          try {
            await session.send(
              0x0f0a,
              Uint8Array.of(selectedIndex >>> 8, selectedIndex & 255),
            );
            return await result;
          } finally {
            active = undefined;
          }
        }, policy.timeoutMs),
      policy.signal,
    );
  };
  return Object.freeze<ViatomPc68Connection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info || !serialResponse) throw new ViatomError("closed");
      return {
        profile: o.profile,
        model: o.model,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse!),
        serialResponse: structuredClone(serialResponse),
        identity: "selected-link-info-and-serial",
        requestedStreams: o.streams ? { ...o.streams } : undefined,
        automaticPolling: false,
        automaticHeartbeat: o.heartbeatIntervalMs !== undefined,
        automaticClockSync: false,
        continuity: "not-established",
      };
    },
    getInfo: () =>
      session.operation(
        async () =>
          pin(
            await session.exchange(0xf001),
          ) as ViatomPc68Reply<ViatomPc68Info>,
      ),
    getSerial: () =>
      session.operation(
        async () =>
          pin(await session.exchange(0xf002)) as ViatomPc68Reply<
            Extract<ViatomPc68Data, { kind: "serial" }>
          >,
      ),
    getConfig: () => session.operation(() => reply(0x0f0c, "config")),
    getTime: () => session.operation(() => reply(0x0f06, "time")),
    setStreaming(stream, enabled) {
      if (
        !["parameters", "wave"].includes(stream) ||
        typeof enabled !== "boolean"
      )
        return Promise.reject(new ViatomError("input"));
      return session.operation(() =>
        reply(
          stream === "parameters" ? 0x0f04 : 0x0f05,
          "stream-ack",
          Uint8Array.of(enabled ? 1 : 0),
        ),
      );
    },
    heartbeat(intervalByte = 5) {
      const n = viatomBound(intervalByte, 0, 255);
      return session.operation(() =>
        reply(0x0f00, "heartbeat", Uint8Array.of(n)),
      );
    },
    listFiles(options = {}) {
      if (!options || typeof options !== "object" || Array.isArray(options))
        throw new ViatomError("input");
      const maxEntries = viatomBound(options.maxEntries ?? 4096, 0, 65535);
      return transfer(
        "list",
        65535,
        options,
        maxEntries,
      ) as Promise<ViatomPc68FileList>;
    },
    readFile(selectedIndex, options = {}) {
      selectedIndex = viatomBound(selectedIndex, 0, 65534);
      return transfer(
        "file",
        selectedIndex,
        options,
      ) as Promise<ViatomPc68FileDownload>;
    },
    async read() {
      await session.ready;
      session.check();
      const r = queue.shift();
      if (r) delivered++;
      return r;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      retainedWaveSamples: waves,
      pendingBytes: decoder.bufferedBytes,
      transferActive: !!active,
      ...heartbeat.stats(),
    }),
    close() {
      if (closing) return closing;
      abortTransfer();
      heartbeat.close();
      session.signal.removeEventListener("abort", abortTransfer);
      const discardedFrames = queue.clear(),
        partialBytes = decoder.bufferedBytes;
      return (closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false as const,
        discardedFrames,
        partialBytes,
      })));
    },
  });
}
