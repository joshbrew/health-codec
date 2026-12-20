import { hapticsFields } from "../../local/haptics-request.js";
import {
  reserveHapticLease,
  markHapticLeaseUnconfirmed,
} from "../../local/haptics-owner.js";
import {
  CapacitorHapticsError as E,
  type CapacitorHapticsPlugin,
  type CapacitorHapticsOptions,
  type CapacitorHapticsConnection,
  type CapacitorHapticsMethod,
  type CapacitorHapticsPlayRequest,
  type CapacitorHapticsReceipt,
  type CapacitorHapticsLifecycle,
  type CapacitorHapticsClose,
  type CapacitorHapticsSelectionState,
  type CapacitorHapticsAcknowledgement,
} from "./types.js";
export const capacitorHapticsFields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new E("input"));
const methods = Object.freeze([
  "impact",
  "notification",
  "vibrate",
  "selectionStart",
  "selectionChanged",
  "selectionEnd",
] as const);
const integer = (v: unknown, min: number, max: number) => {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new E("input");
  return v;
};
export function capacitorHapticsOptions<P extends CapacitorHapticsPlugin>(
  input: CapacitorHapticsOptions<P>,
) {
  const o = capacitorHapticsFields(input, [
    "plugin",
    "loadPlugin",
    "platform",
    "targetUserId",
    "connectionId",
    "maxDurationMs",
    "operationTimeoutMs",
    "closeTimeoutMs",
    "minOutputIntervalMs",
    "lifecycle",
  ]);
  for (const k of ["targetUserId", "connectionId"])
    if (
      typeof o[k] !== "string" ||
      !(o[k] as string).length ||
      (o[k] as string).length > 1024
    )
      throw new E("input");
  if (
    (o.plugin !== undefined && o.loadPlugin !== undefined) ||
    (o.loadPlugin !== undefined && typeof o.loadPlugin !== "function") ||
    (o.platform !== undefined &&
      (typeof o.platform !== "string" || o.platform.length > 128))
  )
    throw new E("input");
  if (o.lifecycle !== undefined) {
    const l = capacitorHapticsFields(o.lifecycle, ["document", "events"]);
    for (const v of [l.document, l.events])
      if (
        v !== undefined &&
        (!v ||
          typeof (v as EventTarget).addEventListener !== "function" ||
          typeof (v as EventTarget).removeEventListener !== "function")
      )
        throw new E("input");
  }
  return Object.freeze({
    ...o,
    maxDurationMs: integer(o.maxDurationMs ?? 5000, 1, 60000),
    operationTimeoutMs: integer(o.operationTimeoutMs ?? 5000, 1, 60000),
    closeTimeoutMs: integer(o.closeTimeoutMs ?? 1000, 1, 10000),
    minOutputIntervalMs: integer(o.minOutputIntervalMs ?? 0, 0, 60000),
  }) as CapacitorHapticsOptions<P> & {
    maxDurationMs: number;
    operationTimeoutMs: number;
    closeTimeoutMs: number;
    minOutputIntervalMs: number;
  };
}
async function load<P>(
  fn: () => Promise<P>,
  ms: number,
  signal?: AbortSignal,
): Promise<P> {
  if (signal?.aborted) throw new E("aborted");
  let timer: ReturnType<typeof setTimeout> | undefined,
    abort: () => void = () => {};
  try {
    return await Promise.race([
      Promise.resolve().then(() => {
        if (signal?.aborted) throw new E("aborted");
        return fn();
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new E("deadline")), ms);
        abort = () => reject(new E("aborted"));
        signal?.addEventListener("abort", abort, { once: true });
        if (signal?.aborted) abort();
      }),
    ]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
/** Explicit opt-in SDK acquisition;no plugin import,installation or positive output is performed here. */
export async function connectCapacitorHaptics<
  P extends CapacitorHapticsPlugin = CapacitorHapticsPlugin,
>(
  input: CapacitorHapticsOptions<P>,
  life?: AbortSignal,
): Promise<CapacitorHapticsConnection<P>> {
  const o = capacitorHapticsOptions(input);
  if (life?.aborted) throw new E("aborted");
  const plugin =
    o.plugin ??
    (o.loadPlugin
      ? (await load(o.loadPlugin, o.operationTimeoutMs, life))?.Haptics
      : undefined);
  if (life?.aborted) throw new E("aborted");
  if (!plugin) throw new E("unavailable");
  const calls: Record<
    CapacitorHapticsMethod,
    (arg?: unknown) => Promise<unknown>
  > = Object.create(null);
  for (const m of methods) {
    const fn = plugin[m];
    if (typeof fn !== "function") throw new E("unsupported");
    calls[m] = (arg?: unknown) =>
      m === "impact" || m === "notification" || m === "vibrate"
        ? fn.call(plugin, arg as never)
        : fn.call(plugin);
  }
  const release = reserveHapticLease(plugin, () => new E("busy"));
  const lifecycle: CapacitorHapticsLifecycle = o.lifecycle ?? {
    ...(typeof document === "undefined" ? {} : { document }),
    ...(typeof window === "undefined" ? {} : { events: window }),
  };
  const source = Object.freeze({
    transport: "capacitor-haptics" as const,
    targetUserId: o.targetUserId,
    connectionId: o.connectionId,
    platform: o.platform ?? "unknown",
  });
  let closed = false,
    closing: Promise<CapacitorHapticsClose> | undefined,
    closeResult: CapacitorHapticsClose | undefined,
    selection: CapacitorHapticsSelectionState = "inactive",
    selectionMayBeActive = false,
    outputIssued = false,
    selectionEndStatus: CapacitorHapticsClose["selectionEnd"] = "not-needed",
    selectionEndRaw: CapacitorHapticsAcknowledgement,
    cleanupStarted = false,
    cleanupDone = false,
    cleanupFailed = false,
    leaseReleased = false,
    lastOutput = -Infinity;
  const pending = new Set<object>(),
    waiters = new Set<() => void>();
  let closeResolve!: (r: CapacitorHapticsClose) => void,
    closeTimer: ReturnType<typeof setTimeout> | undefined;
  function check() {
    if (closed) throw new E("closed");
  }
  function current() {
    check();
    if (
      lifecycle.document &&
      lifecycle.document.visibilityState !== "visible"
    ) {
      void close();
      throw new E("unavailable");
    }
  }
  function releaseIfDone() {
    if (
      closed &&
      cleanupDone &&
      pending.size === 0 &&
      !selectionMayBeActive &&
      !cleanupFailed &&
      !leaseReleased
    ) {
      leaseReleased = true;
      release();
    }
  }
  function finishClose() {
    if (!closeResult) {
      clearTimeout(closeTimer);
      closeResult = Object.freeze({
        forced:
          cleanupFailed ||
          pending.size > 0 ||
          selectionEndStatus === "pending" ||
          selectionEndStatus === "failed",
        pendingRequests: pending.size,
        selectionEnd: selectionEndStatus,
        ...(selectionEndStatus === "resolved" ? { selectionEndRaw } : {}),
        outputStop: outputIssued ? "unsupported" : "not-requested",
      });
      if (closeResult.forced) markHapticLeaseUnconfirmed(plugin!);
      closeResolve(closeResult);
    }
    releaseIfDone();
  }
  function native(
    method: CapacitorHapticsMethod,
    arg?: unknown,
  ): Promise<unknown> {
    const token = {};
    pending.add(token);
    let p: Promise<unknown>;
    try {
      const r = calls[method](arg);
      if (!r || typeof r.then !== "function") throw new E("native");
      p = Promise.resolve(r);
    } catch (e) {
      pending.delete(token);
      throw e;
    }
    return p.then(
      (raw) => {
        if (method === "selectionStart") selection = "active";
        else if (method === "selectionEnd") {
          selectionMayBeActive = false;
          selection = "inactive";
          if (closed) {
            selectionEndStatus = "resolved";
            selectionEndRaw = raw as CapacitorHapticsAcknowledgement;
          }
        }
        pending.delete(token);
        if (closed) drain();
        return raw;
      },
      (e) => {
        if (method.startsWith("selection")) selection = "uncertain";
        pending.delete(token);
        if (closed) drain();
        throw e;
      },
    );
  }
  function drain() {
    if (!closed || pending.size || cleanupStarted) return;
    cleanupStarted = true;
    if (!selectionMayBeActive) {
      if (selectionEndStatus === "pending") selectionEndStatus = "not-needed";
      cleanupDone = true;
      finishClose();
      return;
    }
    selectionEndStatus = "pending";
    selection = "ending";
    let p: Promise<unknown>;
    try {
      p = native("selectionEnd");
    } catch {
      selectionEndStatus = "failed";
      selection = "uncertain";
      cleanupDone = true;
      finishClose();
      return;
    }
    void p.then(
      (raw) => {
        selectionEndRaw = raw as CapacitorHapticsAcknowledgement;
        selectionMayBeActive = false;
        selection = "inactive";
        selectionEndStatus = "resolved";
        cleanupDone = true;
        finishClose();
      },
      () => {
        selection = "uncertain";
        selectionEndStatus = "failed";
        cleanupDone = true;
        finishClose();
      },
    );
  }
  function close(): Promise<CapacitorHapticsClose> {
    if (closing) return closing;
    closing = new Promise((r) => (closeResolve = r));
    closed = true;
    if (selectionMayBeActive) selectionEndStatus = "pending";
    try {
      lifecycle.document?.removeEventListener("visibilitychange", visibility);
      lifecycle.events?.removeEventListener("pagehide", ended);
      life?.removeEventListener("abort", ended);
    } catch {
      cleanupFailed = true;
    }
    for (const cancel of [...waiters]) cancel();
    closeTimer = setTimeout(finishClose, o.closeTimeoutMs);
    drain();
    return closing;
  }
  function ended() {
    void close();
  }
  function visibility() {
    if (lifecycle.document?.visibilityState !== "visible") ended();
  }
  function wait<T>(p: Promise<T>, signal?: AbortSignal): Promise<T> {
    return new Promise((resolve, reject) => {
      let done = false,
        timer: ReturnType<typeof setTimeout>;
      const finish = (e: unknown, v?: T) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        waiters.delete(cancel);
        signal?.removeEventListener("abort", abort);
        if (e) reject(e);
        else resolve(v as T);
      };
      const cancel = () => finish(new E("closed")),
        abort = () => {
          finish(new E("aborted"));
          void close();
        };
      timer = setTimeout(() => {
        finish(new E("deadline"));
        void close();
      }, o.operationTimeoutMs);
      waiters.add(cancel);
      signal?.addEventListener("abort", abort, { once: true });
      if (closed) cancel();
      else if (signal?.aborted) abort();
      void p.then(
        (v) => finish(undefined, v),
        (e) => finish(e),
      );
    });
  }
  async function invoke<M extends CapacitorHapticsMethod>(
    method: M,
    request?: CapacitorHapticsPlayRequest,
    signal?: AbortSignal,
  ): Promise<CapacitorHapticsReceipt<P, M>> {
    current();
    if (signal?.aborted) throw new E("aborted");
    if (pending.size || waiters.size) throw new E("busy");
    const output =
      method === "impact" ||
      method === "notification" ||
      method === "vibrate" ||
      method === "selectionChanged";
    if (method === "selectionStart" && selectionMayBeActive)
      throw new E("busy");
    if (method === "selectionChanged" && selection !== "active")
      throw new E("selection-required");
    if (output) {
      const now = performance.now();
      if (now - lastOutput < o.minOutputIntervalMs) throw new E("busy");
      lastOutput = now;
      outputIssued = true;
    }
    if (method === "selectionStart") {
      selectionMayBeActive = true;
      selection = "starting";
    } else if (method === "selectionEnd") selection = "ending";
    let p: Promise<unknown>;
    try {
      p = native(method, request?.options);
    } catch (e) {
      if (method === "selectionStart" || method === "selectionEnd")
        selection = "uncertain";
      void close();
      throw e instanceof E ? e : new E("native", e);
    }
    try {
      const raw = await wait(p, signal);
      return Object.freeze({
        operation: method,
        source,
        outcome: "resolved" as const,
        ...(request === undefined ? {} : { request }),
        raw,
      }) as CapacitorHapticsReceipt<P, M>;
    } catch (e) {
      void close();
      throw e instanceof E ? e : new E("native", e);
    }
  }
  try {
    if (lifecycle.document && lifecycle.document.visibilityState !== "visible")
      throw new E("unavailable");
    lifecycle.document?.addEventListener("visibilitychange", visibility);
    lifecycle.events?.addEventListener("pagehide", ended);
    life?.addEventListener("abort", ended, { once: true });
    if (life?.aborted) throw new E("aborted");
  } catch (e) {
    void close();
    throw e;
  }
  return Object.freeze({
    source,
    api: Object.freeze({ plugin }),
    get closed() {
      return closed;
    },
    get closeResult() {
      return closeResult;
    },
    profile() {
      current();
      return Object.freeze({
        source,
        auditedPluginVersion: "8.0.2" as const,
        methods,
        capabilities: Object.freeze({
          physicalStop: false as const,
          hardwareAvailable: "unknown" as const,
          durationCompletion: false as const,
          selectionEndIsPhysicalStop: false as const,
        }),
        selection,
        limits: Object.freeze({
          maxDurationMs: o.maxDurationMs,
          operationTimeoutMs: o.operationTimeoutMs,
          closeTimeoutMs: o.closeTimeoutMs,
          minOutputIntervalMs: o.minOutputIntervalMs,
          maxConcurrentCalls: 1 as const,
        }),
      });
    },
    async play<const R extends CapacitorHapticsPlayRequest>(
      input: R,
      signal?: AbortSignal,
    ) {
      const r = capacitorHapticsFields(input, ["kind", "options"]);
      if (!["impact", "notification", "vibrate"].includes(r.kind as string))
        return Promise.reject(new E("input"));
      let options: Record<string, unknown> | undefined;
      if (r.options !== undefined) {
        const key =
          r.kind === "impact"
            ? "style"
            : r.kind === "notification"
              ? "type"
              : "duration";
        options = capacitorHapticsFields(r.options, [key]);
        if (
          (r.kind === "impact" &&
            !["HEAVY", "MEDIUM", "LIGHT"].includes(options.style as string)) ||
          (r.kind === "notification" &&
            !["SUCCESS", "WARNING", "ERROR"].includes(options.type as string))
        )
          return Promise.reject(new E("input"));
        if (r.kind === "vibrate") integer(options.duration, 1, o.maxDurationMs);
        options = Object.freeze({ ...options });
      }
      if (
        r.kind === "vibrate" &&
        options === undefined &&
        300 > o.maxDurationMs
      )
        return Promise.reject(new E("input"));
      const request = Object.freeze({
        kind: r.kind,
        ...(options === undefined ? {} : { options }),
      }) as CapacitorHapticsPlayRequest;
      return invoke(r.kind as R["kind"], request, signal);
    },
    selectionStart: (signal?: AbortSignal) =>
      invoke("selectionStart", undefined, signal),
    selectionChanged: (signal?: AbortSignal) =>
      invoke("selectionChanged", undefined, signal),
    selectionEnd: (signal?: AbortSignal) =>
      invoke("selectionEnd", undefined, signal),
    close,
    stats: () =>
      Object.freeze({
        closed,
        pendingNativeRequests: pending.size,
        pendingWaiters: waiters.size,
        selection,
        outputIssued,
        leaseReleased,
        selectionEnd: selectionEndStatus,
        ...(selectionEndStatus === "resolved" ? { selectionEndRaw } : {}),
      }),
  });
}
