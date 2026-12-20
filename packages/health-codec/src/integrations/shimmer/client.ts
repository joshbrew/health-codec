import type {
  ShimmerSdk,
  ShimmerOptions,
  ShimmerConnection,
  ShimmerDescriptor,
  ShimmerInquiry,
  ShimmerBatch,
  ShimmerFrame,
  ShimmerValue,
  ShimmerStopReport,
} from "./types.js";
import { ShimmerError, snapshot, invalid, text, integer } from "./snapshot.js";

const usedClients = new WeakSet<object>();
const inquiryKeys = new Set([
  "opcode",
  "adcRaw",
  "samplingRateHz",
  "numChannels",
  "bufferSize",
  "channelIds",
  "schema",
  "bytes",
]);
const frameKeys = new Set([
  "deviceId",
  "fields",
  "raw",
  "crcOk",
  "timestampValid",
]);
const entriesExcept = (v: object, keys: ReadonlySet<string>) =>
  Object.freeze(
    Object.fromEntries(Object.entries(v).filter(([k]) => !keys.has(k))),
  ) as Readonly<Record<string, ShimmerValue>>;
const safeError = (e: unknown) =>
  e instanceof ShimmerError ? e : new ShimmerError("source-error");
function validateInquiry(
  i: ShimmerInquiry,
  model: ShimmerOptions<ShimmerSdk>["model"],
) {
  if (
    !integer(i.opcode, 0, 255) ||
    !integer(i.adcRaw, 1, 65535) ||
    !Number.isFinite(i.samplingRateHz) ||
    i.samplingRateHz <= 0 ||
    i.samplingRateHz > 32768 ||
    !integer(i.numChannels, 0, 128) ||
    !integer(i.bufferSize, 0, 255) ||
    !(i.bytes instanceof Uint8Array) ||
    i.bytes.length > 4096 ||
    !Array.isArray(i.channelIds) ||
    i.channelIds.length !== i.numChannels ||
    i.channelIds.some((id) => !integer(id, 0, 255)) ||
    new Set(i.channelIds).size !== i.numChannels
  )
    return invalid();
  const s = i.schema;
  if (
    !s ||
    s.trusted !== true ||
    s.generation !== model ||
    s.generationAssumed === true ||
    s.unknownChannelIds?.length ||
    !Array.isArray(s.fields) ||
    s.fields.length !== i.numChannels ||
    s.fields.some((f) => f.assumed === true || f.offsetTrusted === false)
  )
    throw new ShimmerError("untrusted-schema");
  if (
    !["u16", "u24"].includes(s.timestampFmt) ||
    !integer(s.frameBytes, 3, 4096) ||
    !integer(s.enabledSensors, 0, 0xffffffff) ||
    !integer(s.dataPreambleByte, 0, 255)
  )
    return invalid();
  let width = 1 + (s.timestampFmt === "u16" ? 2 : 3);
  s.fields.forEach((f, index) => {
    if (
      f.id !== i.channelIds[index] ||
      !text(f.name) ||
      !text(f.fmt) ||
      !["le", "be"].includes(f.endian) ||
      !integer(f.sizeBytes, 1, 8)
    )
      return invalid();
    width += f.sizeBytes;
  });
  if (width !== s.frameBytes) return invalid();
}

/** Owns one fresh Shimmer3/3R SDK client. No SDK import, timer, discovery or native process at module load.
 * Batches copy each emitted frame once because the SDK/transport may reuse its buffers. Class methods stay on sdk.
 * The callback source cannot pause the device: rejected output/overflow closes the connection visibly.
 */
export async function connectShimmer<C extends ShimmerSdk>(
  options: ShimmerOptions<C> & {
    readonly signal?: AbortSignal;
    readonly onBatch: (batch: ShimmerBatch) => void | Promise<void>;
    readonly onError?: (error: ShimmerError) => void;
  },
): Promise<ShimmerConnection<C>> {
  options = { ...options };
  if (
    !["shimmer3", "shimmer3r"].includes(options.model) ||
    !["serial", "bluetooth"].includes(options.transport) ||
    options.ownership !== "exclusive" ||
    !text(options.expectedDeviceId) ||
    typeof options.createClient !== "function" ||
    typeof options.onBatch !== "function" ||
    (options.open !== undefined && typeof options.open !== "function")
  )
    throw new TypeError("Invalid Shimmer setup");
  const batchSize = options.batchFrames ?? 16,
    byteLimit = options.maxBatchBytes ?? 1048576;
  if (!integer(batchSize, 1, 256) || !integer(byteLimit, 1024, 16777216))
    throw new RangeError("Invalid Shimmer batch bounds");
  if (options.signal?.aborted) throw new ShimmerError("aborted");
  const sdk = options.createClient();
  if (!sdk || typeof sdk !== "object" || usedClients.has(sdk))
    throw new ShimmerError("sdk-reused");
  // Never steal callback ownership from an existing application/session.
  if (sdk.onStreamFrame !== null || sdk.onDisconnect !== null)
    throw new ShimmerError("sdk-reused");
  usedClients.add(sdk);
  let closed = false,
    closing: Promise<void> | undefined,
    operation: Promise<unknown> | undefined,
    starting: Promise<void> | undefined,
    stopping: Promise<ShimmerStopReport> | undefined,
    active = false,
    stopNeeded = false,
    sequence = 0,
    notified = false,
    descriptor!: ShimmerDescriptor,
    descriptorBytes = 0,
    batchBytes = 0,
    frames: ShimmerFrame[] = [],
    pendingBytes = 0,
    pending = 0,
    layout:
      | readonly { name: string; kind: string | null; unit: string | null }[]
      | undefined,
    lastStop: ShimmerStopReport = Object.freeze({
      status: "not-started",
      discardedPartialFrames: 0,
    });
  const life = new AbortController();
  const check = () => {
    if (closed || options.signal?.aborted)
      throw new ShimmerError(options.signal?.aborted ? "aborted" : "closed");
  };
  const step = async <T>(fn: () => Promise<T>): Promise<T> => {
    check();
    const p = Promise.resolve().then(fn);
    operation = p;
    try {
      const value = await p;
      check();
      return value;
    } finally {
      if (operation === p) operation = undefined;
    }
  };
  const fail = (error: unknown) => {
    const e = safeError(error);
    if (!notified) {
      notified = true;
      try {
        options.onError?.(e);
      } catch {}
    }
    void close().catch(() => {});
  };
  async function refresh() {
    const hw =
      options.model === "shimmer3"
        ? sdk.deviceVersion
        : await step(() =>
            sdk.readDeviceVersion
              ? sdk.readDeviceVersion()
              : Promise.reject(new ShimmerError("invalid-output")),
          );
    if (!hw || hw.hardwareVersion !== (options.model === "shimmer3" ? 3 : 10))
      throw new ShimmerError("identity-changed");
    const firmware =
      options.model === "shimmer3"
        ? (sdk.firmwareVersion ?? null)
        : await step(() =>
            sdk.readFwVersion
              ? sdk.readFwVersion()
              : Promise.reject(new ShimmerError("invalid-output")),
          );
    const native = await step(() => sdk.inquiry()),
      owned = snapshot(native, 262144);
    const inquiry = owned.value as unknown as ShimmerInquiry;
    validateInquiry(inquiry, options.model);
    const firmwareCopy = snapshot(firmware, 65536);
    descriptorBytes = owned.bytes + firmwareCopy.bytes + 1024;
    if (descriptorBytes > byteLimit) throw new ShimmerError("capacity");
    descriptor = Object.freeze({
      model: options.model,
      deviceId: options.expectedDeviceId,
      hardwareVersion: hw.hardwareVersion as 3 | 10,
      transport: options.transport,
      inquiry,
      inquiryExtensions: entriesExcept(inquiry, inquiryKeys),
      firmware: firmwareCopy.value,
      decoder: "host-supplied-shimmer-sdk",
    });
    layout = undefined;
    batchBytes = descriptorBytes;
  }
  sdk.onDisconnect = () => fail(new ShimmerError("source-error"));
  sdk.onStreamFrame = (native) => {
    if (closed || !active) return;
    try {
      const owned = snapshot(native, byteLimit, true),
        frame = owned.value as unknown as ShimmerFrame;
      if (frame.deviceId !== options.expectedDeviceId)
        throw new ShimmerError("identity-changed");
      if (
        !Array.isArray(frame.fields) ||
        frame.fields.length > 256 ||
        (frame.raw !== null &&
          (!(frame.raw instanceof Uint8Array) || frame.raw.length > 4096)) ||
        ![null, true, false].includes(frame.crcOk) ||
        typeof frame.timestampValid !== "boolean"
      )
        return invalid();
      const keys = layout ? undefined : new Set<string>();
      frame.fields.forEach((f, index) => {
        if (
          !f ||
          !text(f.name) ||
          typeof f.value !== "number" ||
          !(
            f.unit === null ||
            (typeof f.unit === "string" && f.unit.length <= 256)
          ) ||
          ![null, "raw", "cal"].includes(f.kind)
        )
          return invalid();
        const before = layout?.[index];
        if (layout) {
          if (
            !before ||
            before.name !== f.name ||
            before.kind !== f.kind ||
            before.unit !== f.unit
          )
            throw new ShimmerError("identity-changed");
        } else {
          const key = JSON.stringify([f.name, f.kind]);
          if (keys!.has(key)) return invalid();
          keys!.add(key);
        }
      });
      if (layout && layout.length !== frame.fields.length)
        throw new ShimmerError("identity-changed");
      layout ??= frame.fields.map((f) => ({
        name: f.name,
        kind: f.kind,
        unit: f.unit,
      }));
      if (!Number.isSafeInteger(sequence + 1))
        throw new ShimmerError("capacity");
      const extensions = entriesExcept(frame, frameKeys);
      const result = Object.freeze({
        deviceId: frame.deviceId,
        fields: frame.fields,
        raw: frame.raw,
        crcOk: frame.crcOk,
        timestampValid: frame.timestampValid,
        sequence: sequence++,
        extensions,
      });
      batchBytes += owned.bytes + 128 + Object.keys(extensions).length * 32;
      if (
        batchBytes > byteLimit ||
        batchBytes + pendingBytes > byteLimit ||
        pending >= 64
      )
        throw new ShimmerError("capacity");
      frames.push(result);
      if (frames.length === batchSize) {
        const batch = Object.freeze({
          descriptor,
          frames: Object.freeze(frames),
          hardwareLossKnown: false as const,
          retainedBytes: batchBytes,
        });
        frames = [];
        batchBytes = descriptorBytes;
        pending++;
        pendingBytes += batch.retainedBytes;
        // Bound even a consumer that ignores returned credit; never create an unbounded promise chain.
        Promise.resolve(options.onBatch(batch))
          .catch(fail)
          .finally(() => {
            pending--;
            pendingBytes -= batch.retainedBytes;
          });
      }
    } catch (error) {
      fail(error);
    }
  };
  function close(): Promise<void> {
    if (closing) return closing;
    closed = true;
    active = false;
    life.abort();
    options.signal?.removeEventListener("abort", aborted);
    sdk.onStreamFrame = null;
    sdk.onDisconnect = null;
    const partial = frames.length;
    frames = [];
    closing = (async () => {
      // A browser picker/SDK command may not be cancelable. Fence its completion before final teardown.
      await operation?.catch(() => {});
      await starting?.catch(() => {});
      await stopping?.catch(() => {});
      try {
        if (stopNeeded) {
          stopNeeded = false;
          try {
            await sdk.stopStreaming();
            lastStop = Object.freeze({
              status: "sdk-resolved",
              discardedPartialFrames: partial,
            });
          } catch {
            lastStop = Object.freeze({
              status: "failed",
              discardedPartialFrames: partial,
            });
          }
        }
      } finally {
        await sdk.disconnect();
      }
    })();
    return closing;
  }
  const aborted = () => fail(new ShimmerError("aborted"));
  options.signal?.addEventListener("abort", aborted, { once: true });
  const connection: ShimmerConnection<C> = Object.freeze({
    sdk,
    get descriptor() {
      return descriptor;
    },
    get closed() {
      return closed;
    },
    get lastStop() {
      return lastStop;
    },
    start(): Promise<void> {
      if (starting) return starting;
      check();
      if (active || stopping) return Promise.reject(new ShimmerError("busy"));
      starting = (async () => {
        try {
          await refresh();
          check();
          active = true;
          stopNeeded = true;
          await step(() => sdk.startStreaming());
        } catch (error) {
          fail(error);
          throw safeError(error);
        }
      })().finally(() => {
        starting = undefined;
      });
      return starting;
    },
    stop(): Promise<ShimmerStopReport> {
      if (stopping) return stopping;
      check();
      stopping = (async () => {
        await starting;
        check();
        active = false;
        const partial = frames.length;
        frames = [];
        batchBytes = descriptorBytes;
        if (!stopNeeded) return lastStop;
        stopNeeded = false;
        try {
          await step(() => sdk.stopStreaming());
          lastStop = Object.freeze({
            status: "sdk-resolved",
            discardedPartialFrames: partial,
          });
          return lastStop;
        } catch (error) {
          lastStop = Object.freeze({
            status: "failed",
            discardedPartialFrames: partial,
          });
          fail(error);
          throw safeError(error);
        }
      })().finally(() => {
        stopping = undefined;
      });
      return stopping;
    },
    close,
  });
  try {
    await step(() =>
      options.open ? options.open(sdk, life.signal) : sdk.connect(),
    );
    await refresh();
    check();
    return connection;
  } catch (error) {
    await close().catch(() => {});
    throw safeError(error);
  }
}
