import { callbackDevice, LocalDeviceError } from "../../../api/callback.js";
import { healthReading } from "../../../api/index.js";
import { utf8Length } from "../../../files/binary.js";
import type { HealthOperationContext } from "../../../api/types.js";
import {
  hapticsFields,
  assertHapticsSignal,
} from "../../../local/haptics-request.js";
import {
  snapshotHaptxRosInput,
  checkedHaptxRosValue,
  HaptxRosError,
  haptxRosDecodeLimits,
} from "./reader.js";
import type { HaptxRosDecodeOptions } from "./types.js";
import type {
  HaptxRosBinding,
  HaptxRosHost,
  HaptxRosDeviceOptions,
  HaptxRosDeviceDefinition,
  HaptxRosConnection,
  HaptxRosDescriptor,
  HaptxRosNativeClose,
  HaptxRosCloseResult,
  HaptxRosObservation,
  HaptxRosOpenRequest,
  HaptxRosStartRequest,
} from "./device-types.js";
type Code = NonNullable<
  HaptxRosDeviceDefinition<
    HaptxRosHost,
    readonly HaptxRosBinding[]
  >["api"]["lastFailure"]
>;
export class HaptxRosDeviceError extends Error {
  constructor(readonly code: Code) {
    super(`HaptX ROS device: ${code}`);
    this.name = "HaptxRosDeviceError";
  }
}
const fail = (code: Code): never => {
  throw new HaptxRosDeviceError(code);
};
const fields = (input: unknown, keys: readonly string[]) =>
  hapticsFields(input, keys, () => new HaptxRosDeviceError("input"));
const text = (v: unknown, empty = false): v is string =>
  typeof v === "string" &&
  v.length <= 256 &&
  (empty || v.length > 0) &&
  !/[\x00-\x1f\x7f]/.test(v);
const kinds = [
  "HaptxState",
  "BiotacNormalized",
  "FingerBrakeState",
  "FullHandState",
  "TactorGroupState",
  "TactorState",
];
const fingers = ["th", "ff", "mf", "rf", "lf"] as const;
const owners = /* @__PURE__ */ new WeakMap<object, object>();
function bound(v: unknown, fallback: number, max: number) {
  const n = v === undefined ? fallback : v;
  if (!Number.isSafeInteger(n) || (n as number) < 1 || (n as number) > max)
    return fail("input");
  return n as number;
}
function bindings(input: unknown): readonly HaptxRosBinding[] {
  const value = snapshotHaptxRosInput(input, {
    maxBytes: 65536,
    maxValues: 4096,
    maxDepth: 12,
    maxArrayLength: 32,
  }).value;
  if (!Array.isArray(value) || !value.length || value.length > 32)
    return fail("input");
  const ids = new Set(),
    topics = new Set();
  for (const item of value) {
    const b = fields(item, ["id", "type", "topic", "publisherId", "frames"]);
    if (
      typeof b.id !== "string" ||
      !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(b.id) ||
      !text(b.topic) ||
      !/^\/(?:[A-Za-z_][A-Za-z0-9_]*)(?:\/[A-Za-z_][A-Za-z0-9_]*)*$/.test(
        b.topic,
      ) ||
      !text(b.publisherId) ||
      !kinds.includes(b.type as string) ||
      ids.has(b.id) ||
      topics.has(b.topic)
    )
      return fail("input");
    ids.add(b.id);
    topics.add(b.topic);
    if (b.type === "HaptxState") {
      if (b.frames !== "preserve") {
        const f = fields(b.frames, fingers);
        if (Object.keys(f).length !== 5) return fail("input");
        for (const key of fingers) {
          const pair = fields(f[key], ["parent", "child"]);
          if (
            Object.keys(pair).length !== 2 ||
            !text(pair.parent, true) ||
            !text(pair.child, true)
          )
            return fail("input");
        }
      }
    } else if (b.frames !== undefined) return fail("input");
  }
  return value as readonly HaptxRosBinding[];
}
function same(a: readonly HaptxRosBinding[], b: readonly HaptxRosBinding[]) {
  if (a.length !== b.length) return false;
  return a.every((x) => {
    const y = b.find((y) => y.id === x.id);
    if (
      !y ||
      x.type !== y.type ||
      x.topic !== y.topic ||
      x.publisherId !== y.publisherId
    )
      return false;
    if (x.type !== "HaptxState") return true;
    if (y.type !== "HaptxState") return false;
    const left = x.frames,
      right = y.frames;
    return left === "preserve"
      ? right === "preserve"
      : right !== "preserve" &&
          fingers.every(
            (k) =>
              left[k].parent === right[k].parent &&
              left[k].child === right[k].child,
          );
  });
}
type Config = {
  host: HaptxRosHost;
  open: HaptxRosHost["open"];
  request: HaptxRosOpenRequest;
  bindingsById: ReadonlyMap<string, HaptxRosBinding>;
  decode: HaptxRosDecodeOptions;
  closeTimeoutMs: number;
};
class Session {
  native: HaptxRosConnection | undefined;
  descriptor: HaptxRosDescriptor | undefined;
  closed = false;
  validated = 0;
  lastSequence = 0;
  lastReceivedMonotonicNs: bigint | undefined;
  lastFailure: Code | undefined;
  lastCloseResult: HaptxRosCloseResult | undefined;
  private closing: Promise<void> | undefined;
  private nativeClosing: Promise<void> | undefined;
  private earlySubscription: string | undefined;
  constructor(
    readonly config: Config,
    readonly onFailure: (error: LocalDeviceError) => void,
  ) {}
  error(code: Code): never {
    this.lastFailure = code;
    return fail(code);
  }
  private receipt(input: unknown): HaptxRosNativeClose {
    const r = snapshotHaptxRosInput(input, {
      maxBytes: 65536,
      maxValues: 4096,
      maxDepth: 12,
    }).value as HaptxRosNativeClose;
    const expected = this.descriptor?.subscriptionId ?? this.earlySubscription;
    if (
      !r ||
      r.sourceId !== this.config.request.sourceId ||
      !text(r.subscriptionId) ||
      (expected && r.subscriptionId !== expected) ||
      typeof r.forced !== "boolean" ||
      typeof r.subscriptionsClosed !== "boolean" ||
      (!r.forced && !r.subscriptionsClosed)
    )
      return fail("format");
    return r;
  }
  private report(native: HaptxRosNativeClose) {
    this.lastCloseResult = Object.freeze({
      status: "reported",
      forced: native.forced,
      native,
    });
    if (!native.forced && owners.get(this.config.host) === this)
      owners.delete(this.config.host);
  }
  private cleanup(): Promise<void> {
    if (this.nativeClosing) return this.nativeClosing;
    if (!this.native) {
      this.lastCloseResult ??= Object.freeze({
        status: "unconfirmed",
        forced: true,
        code: "source",
      });
      return Promise.resolve();
    }
    this.nativeClosing = Promise.resolve().then(async () => {
      try {
        this.report(this.receipt(await this.native!.close()));
      } catch (error) {
        this.lastCloseResult = Object.freeze({
          status: "unconfirmed",
          forced: true,
          code:
            error instanceof HaptxRosDeviceError ||
            error instanceof HaptxRosError
              ? "format"
              : "source",
        });
      }
    });
    return this.nativeClosing;
  }
  close(): Promise<void> {
    if (this.closing) return this.closing;
    this.closed = true;
    this.closing = Promise.resolve().then(async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          this.cleanup(),
          new Promise<void>((resolve) => {
            timer = setTimeout(() => {
              this.lastCloseResult = Object.freeze({
                status: "unconfirmed",
                forced: true,
                code: "deadline",
              });
              resolve();
            }, this.config.closeTimeoutMs);
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
    });
    return this.closing;
  }
  async open(
    push: (r: HaptxRosObservation, bytes: number) => Promise<void>,
    signal: AbortSignal,
  ) {
    if (signal.aborted) return this.error("aborted");
    const owner = owners.get(this.config.host);
    if (owner)
      return this.error(
        owner instanceof Session && owner.lastCloseResult?.forced
          ? "ownership"
          : "busy",
      );
    owners.set(this.config.host, this);
    const abort = () => {
      void this.close();
    };
    signal.addEventListener("abort", abort, { once: true });
    const fault = (code: Code) => {
      this.lastFailure = code;
      this.onFailure(
        new LocalDeviceError(
          code === "capacity"
            ? "capacity"
            : code === "source"
              ? "source-error"
              : "invalid-output",
        ),
      );
      void this.close();
    };
    try {
      const native = await this.config.open.call(
        this.config.host,
        this.config.request,
        {
          push: async (input) => {
            if (this.closed || signal.aborted) return this.error("closed");
            try {
              const snapshot = snapshotHaptxRosInput(input, this.config.decode),
                r = snapshot.value as HaptxRosObservation;
              const binding = this.config.bindingsById.get(r?.bindingId ?? "");
              if (
                !r ||
                r.sourceId !== this.config.request.sourceId ||
                !text(r.subscriptionId) ||
                !binding ||
                r.topic !== binding.topic ||
                r.publisherId !== binding.publisherId ||
                r.messageType !== `haptx_interfaces/msg/${binding.type}` ||
                (this.descriptor &&
                  r.subscriptionId !== this.descriptor.subscriptionId) ||
                (this.earlySubscription &&
                  r.subscriptionId !== this.earlySubscription)
              )
                return this.error("identity");
              if (
                !Number.isSafeInteger(r.sequence) ||
                r.sequence <= this.lastSequence ||
                typeof r.receivedMonotonicNs !== "bigint" ||
                r.receivedMonotonicNs < 0n ||
                r.receivedMonotonicNs > 18446744073709551615n ||
                (this.lastReceivedMonotonicNs !== undefined &&
                  r.receivedMonotonicNs < this.lastReceivedMonotonicNs)
              )
                return this.error("identity");
              checkedHaptxRosValue(binding.type, r.message);
              if (
                binding.type === "HaptxState" &&
                binding.frames !== "preserve"
              ) {
                const pose =
                  r.message as import("./types.js").HaptxRosHaptxState;
                for (const k of fingers)
                  if (
                    pose[k].header.frame_id !== binding.frames[k].parent ||
                    pose[k].child_frame_id !== binding.frames[k].child
                  )
                    return this.error("identity");
              }
              this.earlySubscription ??= r.subscriptionId;
              this.lastSequence = r.sequence;
              this.lastReceivedMonotonicNs = r.receivedMonotonicNs;
              this.validated++;
              await push(r, snapshot.bytes);
            } catch (error) {
              const code =
                error instanceof HaptxRosDeviceError
                  ? error.code
                  : error instanceof HaptxRosError
                    ? error.code === "capacity"
                      ? "capacity"
                      : "format"
                    : error instanceof LocalDeviceError
                      ? error.code === "capacity"
                        ? "capacity"
                        : "closed"
                      : "source";
              fault(code);
              throw new HaptxRosDeviceError(code);
            }
          },
          fail: () => fault("source"),
        },
        signal,
      );
      this.native = native;
      if (!native || typeof native.close !== "function")
        return this.error("format");
      const d = snapshotHaptxRosInput(native.descriptor, {
        maxBytes: 65536,
        maxValues: 4096,
        maxDepth: 12,
        maxArrayLength: 32,
      }).value as HaptxRosDescriptor;
      if (
        !d ||
        d.sourceId !== this.config.request.sourceId ||
        !text(d.subscriptionId) ||
        !same(this.config.request.bindings, bindings(d.bindings)) ||
        (this.earlySubscription && this.earlySubscription !== d.subscriptionId)
      )
        return this.error("identity");
      this.descriptor = d;
      if (this.closed || signal.aborted || native.closed) {
        await this.cleanup();
        return this.error("closed");
      }
      return this;
    } catch (error) {
      this.lastFailure =
        error instanceof HaptxRosDeviceError
          ? error.code
          : error instanceof HaptxRosError
            ? "format"
            : "source";
      if (!this.native && error && typeof error === "object") {
        const result = Object.getOwnPropertyDescriptor(error, "closeResult");
        if (result && "value" in result)
          try {
            this.report(this.receipt(result.value));
          } catch {}
      }
      await this.close();
      throw error instanceof HaptxRosDeviceError
        ? error
        : new HaptxRosDeviceError(
            error instanceof HaptxRosError ? "format" : "source",
          );
    } finally {
      if (this.closed) signal.removeEventListener("abort", abort);
    }
  }
}
/** Inert passive ROS2 adapter. start() opens only the pinned subscriptions;all source/frames and payload checks precede delivery.
 * Shared callback credits bound data;consumeHealthStream provides awaited app callbacks. No publisher,service or SDK call is created.
 */
export function haptxRosDevice<
  H extends HaptxRosHost,
  const B extends readonly HaptxRosBinding[],
>(options: HaptxRosDeviceOptions<H, B>): HaptxRosDeviceDefinition<H, B> {
  const o = fields(options, [
    "host",
    "sourceId",
    "bindings",
    "decode",
    "maxBufferedReadings",
    "maxBufferedBytes",
    "closeTimeoutMs",
  ]);
  const apiDescriptor =
    o.host && typeof o.host === "object"
      ? Object.getOwnPropertyDescriptor(o.host, "api")
      : undefined;
  let open: unknown,
    prototype = o.host;
  for (
    let depth = 0;
    prototype && typeof prototype === "object" && depth < 8;
    depth++, prototype = Object.getPrototypeOf(prototype)
  ) {
    const descriptor = Object.getOwnPropertyDescriptor(prototype, "open");
    if (descriptor) {
      open = "value" in descriptor ? descriptor.value : undefined;
      break;
    }
  }
  if (
    !o.host ||
    typeof o.host !== "object" ||
    typeof open !== "function" ||
    !apiDescriptor ||
    !("value" in apiDescriptor) ||
    !apiDescriptor.value ||
    typeof apiDescriptor.value !== "object" ||
    !text(o.sourceId)
  )
    return fail("input");
  try {
    utf8Length(o.sourceId);
  } catch {
    return fail("input");
  }
  const selected = bindings(o.bindings),
    decode = Object.freeze({
      ...fields(o.decode === undefined ? {} : o.decode, [
        "maxBytes",
        "maxValues",
        "maxDepth",
        "maxArrayLength",
      ]),
    }) as HaptxRosDecodeOptions;
  haptxRosDecodeLimits(decode);
  const request = Object.freeze({ sourceId: o.sourceId, bindings: selected }),
    config: Config = {
      host: o.host as H,
      open: open as HaptxRosHost["open"],
      request,
      bindingsById: new Map(selected.map((b) => [b.id, b])),
      decode,
      closeTimeoutMs: bound(o.closeTimeoutMs, 5000, 30000),
    },
    bytes = new WeakMap<object, number>();
  let last: Session | undefined;
  const routes = {
    events: { select: (r: HaptxRosObservation) => r },
    ...(selected.some((b) => b.type === "HaptxState")
      ? {
          activity: {
            select: (r: HaptxRosObservation) =>
              r.messageType === "haptx_interfaces/msg/HaptxState"
                ? r
                : undefined,
          },
        }
      : {}),
  };
  const bridge = callbackDevice({
    id: "haptx-ros",
    transport: "ros2-host",
    routes,
    retainedBytes: (r: HaptxRosObservation) => bytes.get(r) ?? 0,
    maxBufferedReadings: bound(o.maxBufferedReadings, 4, 64),
    maxBufferedBytes: bound(o.maxBufferedBytes, 1048576, 67108864),
    connect: async (
      input: HaptxRosStartRequest | undefined,
      callbacks,
      signal,
    ) => {
      const start = fields(input ?? {}, ["signal"]);
      assertHapticsSignal(start.signal, () => new HaptxRosDeviceError("input"));
      const owner = owners.get(config.host);
      if (owner) {
        const code =
          owner instanceof Session && owner.lastCloseResult?.forced
            ? "ownership"
            : "busy";
        if (owner === last && last) last.lastFailure = code;
        return fail(code);
      }
      const s = (last = new Session(config, callbacks.fail));
      return s.open((r, n) => {
        bytes.set(r, n);
        return callbacks.push(r);
      }, signal);
    },
  });
  return Object.freeze({
    ...bridge,
    getProfile(
      r: Record<string, never> | undefined,
      c: HealthOperationContext,
    ) {
      fields(r ?? {}, []);
      const connection = bridge.api.connection();
      if (c.signal.aborted) return fail("aborted");
      if (c.session !== connection) return fail("closed");
      const d = connection.descriptor!;
      return healthReading(d, d);
    },
    api: Object.freeze({
      native: apiDescriptor.value,
      connection: () => bridge.api.connection().native!,
      stats: () =>
        Object.freeze({
          ...bridge.api.bufferStats(),
          validated: last?.validated ?? 0,
          lastSequence: last?.lastSequence ?? 0,
          lastReceivedMonotonicNs: last?.lastReceivedMonotonicNs,
        }),
      get lastCloseResult() {
        return last?.lastCloseResult;
      },
      get lastFailure() {
        return last?.lastFailure;
      },
    }),
  }) as unknown as HaptxRosDeviceDefinition<H, B>;
}
