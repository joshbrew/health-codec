import { stringifyAppleJson } from "./json.js";
import {
  reserveHapticLease,
  markHapticLeaseUnconfirmed,
} from "../../local/haptics-owner.js";
import { readAhap, writeAhap } from "./ahap.js";
import { assertHapticsSignal } from "../../local/haptics-request.js";
import {
  AppleHapticsError as E,
  type CoreHapticsBridge,
  type CoreHapticsCapabilitiesBase,
  type CoreHapticsCapabilitiesFor,
  type CoreHapticsRequests,
  type CoreHapticsResponses,
  type CoreHapticsOpened,
  type AppleHapticsOptions,
  type AppleHapticsConnection,
  type AppleHapticsClose,
  type AppleHapticsCommands,
  type AppleHapticsCommandRequest,
} from "./native-types.js";
export function appleHapticsFields(
  value: unknown,
  allowed: readonly string[],
): Record<string, unknown> {
  if (
    !value ||
    typeof value !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    throw new E("input");
  const result: Record<string, unknown> = Object.create(null);
  for (const k of Reflect.ownKeys(value)) {
    if (typeof k !== "string" || !allowed.includes(k)) throw new E("input");
    const d = Object.getOwnPropertyDescriptor(value, k)!;
    if (!("value" in d) || !d.enumerable) throw new E("input");
    result[k] = d.value;
  }
  return result;
}
/** Explicit host bridge. Registration/setup never probes readiness with physical output. */
export async function connectAppleHaptics<
  B extends CoreHapticsBridge<CoreHapticsCapabilitiesBase>,
>(
  input: AppleHapticsOptions<B>,
  signal?: AbortSignal,
): Promise<AppleHapticsConnection<B>> {
  const o = appleHapticsFields(input, [
    "bridge",
    "engine",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "signal",
    "onEvent",
    "onCallbackError",
  ]);
  const bridge = input.bridge;
  if (
    !bridge ||
    typeof bridge.request !== "function" ||
    typeof bridge.subscribe !== "function"
  )
    throw new E("input");
  const budget = (v: unknown, d: number) => {
    const n = v ?? d;
    if (!Number.isSafeInteger(n) || Number(n) < 1 || Number(n) > 60000)
      throw new E("input");
    return Number(n);
  };
  const requestMs = budget(o.requestTimeoutMs, 5000),
    closeMs = budget(o.closeTimeoutMs, 2000);
  const engine = appleHapticsFields(o.engine ?? {}, [
    "playsHapticsOnly",
    "playsAudioOnly",
    "autoShutdown",
    "mutedForAudio",
    "mutedForHaptics",
  ]);
  if (
    Object.values(engine).some((v) => typeof v !== "boolean") ||
    (engine.playsAudioOnly && engine.playsHapticsOnly)
  )
    throw new E("input");
  for (const k of ["onEvent", "onCallbackError"])
    if (o[k] !== undefined && typeof o[k] !== "function") throw new E("input");
  const signals = [input.signal, signal].filter(
    (s): s is AbortSignal => s !== undefined,
  );
  for (const s of signals) assertHapticsSignal(s, () => new E("input"));
  if (signals.some((s) => s.aborted)) throw new E("aborted");
  const onEvent = input.onEvent,
    onCallbackError = input.onCallbackError;
  const release = reserveHapticLease(bridge, () => new E("busy"));
  let closed = false,
    opening = true,
    opened: CoreHapticsOpened<CoreHapticsCapabilitiesFor<B>> | undefined,
    sessionId: string | undefined,
    closing: Promise<AppleHapticsClose> | undefined,
    closeResult: AppleHapticsClose | undefined,
    detach: (() => void) | undefined,
    closeAck = false,
    uncertainOpen = false,
    cleanupFailed = false;
  const pending = new Set<object>(),
    waiters = new Set<() => void>();
  const maybeRelease = () => {
    if (
      closed &&
      !cleanupFailed &&
      !opening &&
      pending.size === 0 &&
      ((!opened && !uncertainOpen) || closeAck)
    )
      release();
  };
  const track = <M extends keyof CoreHapticsRequests>(
    method: M,
    request: CoreHapticsRequests[M],
  ): Promise<CoreHapticsResponses<CoreHapticsCapabilitiesFor<B>>[M]> => {
    const token = {};
    pending.add(token);
    let native: Promise<CoreHapticsResponses<CoreHapticsCapabilitiesFor<B>>[M]>;
    try {
      native = Promise.resolve(bridge.request(method, request)) as Promise<
        CoreHapticsResponses<CoreHapticsCapabilitiesFor<B>>[M]
      >;
    } catch (e) {
      native = Promise.reject(e);
    }
    const done = () => {
      pending.delete(token);
      maybeRelease();
    };
    void native.then(done, done);
    return native;
  };
  const wait = <T>(
    p: Promise<T>,
    ms: number,
    s?: AbortSignal,
    cleanup = false,
  ): Promise<T> =>
    new Promise((resolve, reject) => {
      let finished = false;
      const finish = (e?: unknown, v?: T) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        s?.removeEventListener("abort", abort);
        waiters.delete(cancel);
        e ? reject(e) : resolve(v as T);
      };
      const cancel = () => finish(new E("closed")),
        abort = () => {
          finish(new E("aborted"));
          void close();
        };
      const timer = setTimeout(() => {
        finish(new E("deadline"));
        if (!cleanup) void close();
      }, ms);
      if (!cleanup) waiters.add(cancel);
      s?.addEventListener("abort", abort, { once: true });
      if (s?.aborted) abort();
      void p.then(
        (v) => finish(undefined, v),
        (e) => finish(e instanceof E ? e : new E("native", e)),
      );
    });
  let closeNativeRequest: Promise<CoreHapticsResponses["close"]> | undefined;
  const validClose = (v: CoreHapticsResponses["close"]) => {
    try {
      const fields = appleHapticsFields(v, [
        "session",
        "stopped",
        "errors",
        "playersReleased",
        "audioReleased",
        "audioRequested",
      ]);
      return (
        fields.session === sessionId &&
        typeof fields.stopped === "boolean" &&
        Array.isArray(fields.errors) &&
        [
          fields.playersReleased,
          fields.audioReleased,
          fields.audioRequested,
        ].every((n) => Number.isSafeInteger(n) && Number(n) >= 0)
      );
    } catch {
      return false;
    }
  };
  const closeAccepted = (v: CoreHapticsResponses["close"]) => {
    try {
      return (
        validClose(v) &&
        v.stopped === true &&
        v.errors.length === 0 &&
        v.audioReleased === v.audioRequested
      );
    } catch {
      return false;
    }
  };
  const nativeClose = async (): Promise<AppleHapticsClose["native"]> => {
    if (!opened) return uncertainOpen ? "failed" : "not-opened";
    // Defer invocation until this shared promise is published, including synchronous host reentry.
    const p =
      closeNativeRequest ??
      (closeNativeRequest = Promise.resolve().then(() =>
        track("close", { session: sessionId! }),
      ));
    void p.then(
      (v) => {
        if (closeAccepted(v)) {
          closeAck = true;
          maybeRelease();
        }
      },
      () => {},
    );
    try {
      const v = await wait(p, closeMs, undefined, true);
      if (!validClose(v)) throw new E("protocol");
      return v;
    } catch (e) {
      return e instanceof E && e.code === "deadline" ? "deadline" : "failed";
    }
  };
  function close(): Promise<AppleHapticsClose> {
    if (closing) return closing;
    closed = true;
    // Publish before callbacks/native calls so reentry sees one close operation.
    let resolve!: (v: AppleHapticsClose) => void;
    closing = new Promise((r) => {
      resolve = r;
    });
    for (const s of signals) s.removeEventListener("abort", abortLifecycle);
    for (const cancel of [...waiters]) cancel();
    try {
      detach?.();
    } catch (e) {
      cleanupFailed = true;
      callbackError(e);
    }
    detach = undefined;
    void (async () => {
      const native = await nativeClose();
      closeResult = Object.freeze({
        forced:
          cleanupFailed ||
          opening ||
          pending.size > 0 ||
          native === "failed" ||
          native === "deadline" ||
          (typeof native === "object" && !closeAccepted(native)) ||
          (uncertainOpen && !closeAck),
        pendingRequests: pending.size,
        native,
      });
      if (closeResult.forced) markHapticLeaseUnconfirmed(bridge);
      maybeRelease();
      resolve(closeResult);
    })();
    return closing;
  }
  const abortLifecycle = () => {
    void close();
  };
  const callbackError = (e: unknown) => {
    try {
      void Promise.resolve(onCallbackError?.(e)).catch(() => {});
    } catch {}
  };
  try {
    for (const s of signals)
      s.addEventListener("abort", abortLifecycle, { once: true });
    uncertainOpen = true;
    const nativeOpen = track("open", engine);
    // Even if a caller times out, a late opened session is closed and never handed to another owner.
    const accepted = nativeOpen
      .then(async (value) => {
        if (value && typeof value.session === "string" && value.session) {
          opened = value as CoreHapticsOpened<CoreHapticsCapabilitiesFor<B>>;
          sessionId = value.session;
        }
        if (
          !value ||
          typeof value.session !== "string" ||
          !value.session ||
          !Number.isSafeInteger(value.generation) ||
          !value.capabilities ||
          typeof value.capabilities.supportsHaptics !== "boolean" ||
          (value.capabilities.scope === "device"
            ? typeof value.capabilities.supportsAudio !== "boolean"
            : value.capabilities.scope !== "controller-locality" ||
              value.capabilities.supportsAudio !== "unknown")
        )
          throw new E("protocol");
        uncertainOpen = false;
        opened = value as CoreHapticsOpened<CoreHapticsCapabilitiesFor<B>>;
        opening = false;
        if (closed) {
          await nativeClose();
          maybeRelease();
          throw new E("closed");
        }
        return value;
      })
      .catch(async (e) => {
        opening = false;
        if (closed && opened && !closeAck) await nativeClose();
        maybeRelease();
        throw e;
      });
    await wait(accepted, requestMs, signal);
    opening = false;
    if (closed || signals.some((s) => s.aborted)) throw new E("aborted");
    detach = bridge.subscribe((event) => {
      if (!closed && event.session === sessionId) {
        if (event.kind === "closed") void close();
        try {
          void Promise.resolve(onEvent?.(event)).catch(callbackError);
        } catch (e) {
          callbackError(e);
        }
      }
    });
    if (typeof detach !== "function") throw new E("protocol");
    if (closed) {
      detach();
      detach = undefined;
      throw new E("closed");
    }
  } catch (e) {
    await close();
    maybeRelease();
    throw e;
  }
  const invoke = async <M extends AppleHapticsCommands>(
    method: M,
    request: AppleHapticsCommandRequest<M>,
    s?: AbortSignal,
  ): Promise<CoreHapticsResponses<CoreHapticsCapabilitiesFor<B>>[M]> => {
    assertHapticsSignal(s, () => new E("input"));
    if (closed) throw new E("closed");
    if (s?.aborted) throw new E("aborted");
    if (pending.size) throw new E("busy");
    const allowed: Record<AppleHapticsCommands, readonly string[]> = {
      play: ["player", "generation", "atTime"],
      stop: ["player", "generation", "atTime"],
      pause: ["player", "generation", "atTime"],
      resume: ["player", "generation", "atTime"],
      seek: ["player", "generation", "offset"],
      configure: [
        "player",
        "generation",
        "loopEnabled",
        "loopEnd",
        "playbackRate",
        "muted",
      ],
      sendParameters: ["player", "generation", "atTime", "parameters"],
      scheduleCurve: ["player", "generation", "atTime", "curve"],
      releasePlayer: ["player", "generation"],
      registerAudio: ["name", "loopEnabled", "useVolumeEnvelope"],
      unregisterAudio: ["resource"],
      parameterAttributes: ["id"],
      snapshot: [],
    };
    if (!Object.hasOwn(allowed, method)) throw new E("input");
    const acceptsPlayer = allowed[method].includes("player");
    const fields = appleHapticsFields(
      request,
      acceptsPlayer
        ? [...allowed[method], "session", "duration"]
        : allowed[method],
    );
    if (acceptsPlayer) {
      if (Object.hasOwn(fields, "session") && fields.session !== sessionId)
        throw new E("input");
      if (
        Object.hasOwn(fields, "duration") &&
        (typeof fields.duration !== "number" ||
          !Number.isFinite(fields.duration) ||
          fields.duration < 0)
      )
        throw new E("input");
      delete fields.session;
      delete fields.duration;
    }
    // Own bounded native request tree; accessors/non-JSON/cycles cannot cross the bridge.
    const snapshot = JSON.parse(
      stringifyAppleJson(
        fields,
        { maxBytes: 1048576, maxValues: 50000, maxDepth: 16 },
        () => new E("input"),
      ),
    );
    return wait(
      track(method, {
        ...snapshot,
        session: sessionId!,
      } as CoreHapticsRequests[M]),
      requestMs,
      s,
    );
  };
  const connection: AppleHapticsConnection<B> = {
    api: Object.freeze({ bridge, opened: opened! }),
    get closed() {
      return closed;
    },
    get closeResult() {
      return closeResult;
    },
    profile: () => opened!,
    async prepare(request, s) {
      assertHapticsSignal(s, () => new E("input"));
      if (closed) throw new E("closed");
      if (s?.aborted) throw new E("aborted");
      if (pending.size) throw new E("busy");
      const fields = appleHapticsFields(request, ["ahap"]);
      const ahap =
        typeof fields.ahap === "string"
          ? readAhap(fields.ahap).rawText
          : writeAhap(fields.ahap as never);
      return wait(
        track("prepare", { session: sessionId!, ahap }),
        requestMs,
        s,
      );
    },
    command: invoke,
    play: (r, s) => invoke("play", r, s),
    stop: (r, s) => invoke("stop", r, s),
    close,
  };
  return Object.freeze(connection);
}
