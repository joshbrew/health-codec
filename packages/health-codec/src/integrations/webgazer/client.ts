import {
  webGazerConfig,
  wgObject,
  wgViewport,
  wgTarget,
  snapshotWebGazerFrame,
  snapshotWebGazerCalibration,
} from "./codec.js";
import {
  WebGazerError,
  type WebGazerOptions,
  type WebGazerSession,
  type WebGazerCalibrationTarget,
  type WebGazerCloseResult,
  type WebGazerReading,
  type WebGazerErrorCode,
} from "./types.js";

/** Open one owned browser frame. SDK/model imports and camera permission happen here,never on module import or device registration. */
export function createWebGazer(input: WebGazerOptions): WebGazerSession {
  const config = webGazerConfig(input),
    profile = config.profile,
    source = Object.freeze(config.source);
  if (
    typeof document === "undefined" ||
    typeof window === "undefined" ||
    !document.body ||
    typeof MessageChannel === "undefined" ||
    !window.isSecureContext
  )
    throw new WebGazerError("unsupported");
  const origin = window.location.origin;
  if (config.frameUrl && new URL(config.frameUrl).origin !== origin)
    throw new WebGazerError("input");
  let closed = false,
    lastFailure: WebGazerError | undefined,
    closePromise: Promise<WebGazerCloseResult> | undefined,
    port: MessagePort | undefined;
  let nextId = 0,
    busy = false,
    sequence = 0,
    submitted = 0,
    completed = 0,
    connected = false;
  const pending = new Map<
    number,
    {
      resolve: (value: unknown) => void;
      reject: (e: unknown) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();
  const frame = document.createElement("iframe");
  frame.title = "Health-codec owned WebGazer runtime";
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.allow = "camera; autoplay";
  // Same-origin trusted runtime isolation/lifetime,not a security sandbox. SDK DOM,globals and storage policy live only in this child document.
  Object.assign(frame.style, {
    position: "fixed",
    left: "-100000px",
    top: "0",
    border: "0",
    opacity: "0",
    pointerEvents: "none",
  });
  function viewport() {
    const v = wgViewport({
      width: window.innerWidth,
      height: window.innerHeight,
      devicePixelRatio: window.devicePixelRatio,
    });
    frame.style.width = v.width + "px";
    frame.style.height = v.height + "px";
    return v;
  }
  viewport();
  let resolveReady!: () => void, rejectReady!: (e: unknown) => void;
  const ready = new Promise<void>((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  void ready.catch(() => {});
  const errors: WebGazerErrorCode[] = [
    "input",
    "format",
    "capacity",
    "unsupported",
    "backend",
    "busy",
    "closed",
    "aborted",
    "deadline",
  ];
  const error = (e: unknown) =>
    e instanceof WebGazerError ? e : new WebGazerError("backend");
  const check = () => {
    if (closed) throw lastFailure ?? new WebGazerError("closed");
  };
  function fail(e: unknown) {
    lastFailure ??= error(e);
    void close();
  }
  function request(
    op: string,
    extra: Record<string, unknown> = {},
    timeout = profile.limits.timeoutMs,
  ): Promise<unknown> {
    if (!port) return Promise.reject(new WebGazerError("closed"));
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        const e = new WebGazerError("deadline");
        reject(e);
        if (op !== "close") fail(e);
      }, timeout);
      pending.set(id, { resolve, reject, timer });
      try {
        port!.postMessage({ id, op, ...extra });
      } catch (e) {
        clearTimeout(timer);
        pending.delete(id);
        reject(error(e));
        if (op !== "close") fail(e);
      }
    });
  }
  function receive(event: MessageEvent) {
    try {
      const v = wgObject(event.data),
        id = v.id;
      if (
        !Number.isSafeInteger(id) ||
        Object.keys(v).length !== 2 ||
        !("value" in v || "error" in v)
      )
        throw new WebGazerError("format");
      const p = pending.get(id as number);
      if (!p) {
        if (closed) return;
        throw new WebGazerError("format");
      }
      if ("error" in v && !errors.includes(v.error as WebGazerErrorCode))
        throw new WebGazerError("format");
      clearTimeout(p.timer);
      pending.delete(id as number);
      if ("error" in v)
        p.reject(new WebGazerError(v.error as WebGazerErrorCode));
      else p.resolve(v.value);
    } catch (e) {
      fail(e);
    }
  }
  const available = (event: MessageEvent) => {
    if (
      closed ||
      connected ||
      event.source !== frame.contentWindow ||
      event.origin !== origin ||
      event.data !== "health-codec:webgazer:available"
    )
      return;
    connected = true;
    window.removeEventListener("message", available);
    const channel = new MessageChannel();
    port = channel.port1;
    port.onmessage = receive;
    port.onmessageerror = () => fail(new WebGazerError("format"));
    port.start();
    try {
      frame.contentWindow!.postMessage(
        "health-codec:webgazer:connect",
        origin,
        [channel.port2],
      );
      const init = {
        source,
        runtime: profile.runtime,
        regression: profile.regression,
        applyKalmanFilter: profile.applyKalmanFilter,
        video: profile.video,
        ...profile.limits,
      };
      void request("init", { config: init })
        .then((v) => {
          if (v !== null) throw new WebGazerError("format");
          check();
          clearTimeout(startupTimer);
          resolveReady();
        }, fail)
        .catch(fail);
    } catch (e) {
      channel.port2.close();
      fail(e);
    }
  };
  const abort = () => fail(new WebGazerError("aborted")),
    onFrameError = () => fail(new WebGazerError("backend"));
  const startupTimer = setTimeout(
    () => fail(new WebGazerError("deadline")),
    profile.limits.timeoutMs,
  );
  function close(): Promise<WebGazerCloseResult> {
    if (closePromise) return closePromise;
    closed = true;
    clearTimeout(startupTimer);
    rejectReady(lastFailure ?? new WebGazerError("closed"));
    config.signal?.removeEventListener("abort", abort);
    window.removeEventListener("message", available);
    frame.removeEventListener("error", onFrameError);
    for (const p of pending.values()) {
      clearTimeout(p.timer);
      p.reject(lastFailure ?? new WebGazerError("closed"));
    }
    pending.clear();
    closePromise = (async () => {
      let acknowledged = false,
        cameraTracksStopped: boolean | null = null,
        runtimeEndCalled: boolean | null = null,
        frameRemoved = false;
      if (port)
        try {
          const v = wgObject(
            await request("close", {}, profile.limits.closeTimeoutMs),
          );
          if (
            Object.keys(v).length !== 2 ||
            typeof v.cameraTracksStopped !== "boolean" ||
            typeof v.runtimeEndCalled !== "boolean"
          )
            throw new WebGazerError("format");
          cameraTracksStopped = v.cameraTracksStopped;
          runtimeEndCalled = v.runtimeEndCalled;
          acknowledged = true;
        } catch (e) {
          lastFailure ??= error(e);
        }
      try {
        frame.remove();
        frameRemoved = !frame.isConnected;
      } catch {
        lastFailure ??= new WebGazerError("backend");
      }
      port?.close();
      port = undefined;
      return {
        forced: !acknowledged || !frameRemoved || cameraTracksStopped !== true,
        frameRemoved,
        cameraTracksStopped,
        runtimeEndCalled,
        ...(lastFailure ? { failure: { code: lastFailure.code } } : {}),
      };
    })();
    return closePromise;
  }
  async function exclusive<T>(op: () => Promise<T>): Promise<T> {
    check();
    if (busy) throw new WebGazerError("busy");
    busy = true;
    try {
      await ready;
      check();
      return await op();
    } catch (e) {
      if (!["input", "busy"].includes(error(e).code)) fail(e);
      throw error(e);
    } finally {
      busy = false;
    }
  }
  const read = async (target?: WebGazerCalibrationTarget) => {
    check();
    if (busy) throw new WebGazerError("busy");
    // Validate the host request before admission;bad targets never resume the SDK or close a healthy session.
    const v = viewport(),
      t = target === undefined ? undefined : wgTarget(target, v);
    return exclusive(async () => {
      submitted++;
      const raw = await request(t ? "calibrate" : "read", {
        viewport: v,
        ...(t ? { target: t } : {}),
      });
      check();
      const native = snapshotWebGazerFrame(
        raw,
        profile.limits.maxResultBytes,
        false,
      );
      completed++;
      return {
        ...native,
        source,
        kind: "webcam-gaze-estimate",
        sequence: sequence++,
        clockId: "webgazer-begin-ms",
        receivedTimeMs: performance.now(),
        viewport: v,
      } as WebGazerReading;
    });
  };
  window.addEventListener("message", available);
  frame.addEventListener("error", onFrameError);
  config.signal?.addEventListener("abort", abort, { once: true });
  if (config.signal?.aborted) abort();
  else
    try {
      if (config.frameUrl) frame.src = config.frameUrl;
      else {
        const url =
            config.bootstrapUrl ??
            new URL("./webgazer-frame.js", import.meta.url).href,
          literal = JSON.stringify(url).replaceAll("<", "\\u003c");
        frame.srcdoc =
          '<!doctype html><meta charset="utf-8"><title>WebGazer runtime</title><script type="module">import {serveWebGazerFrame} from ' +
          literal +
          ";serveWebGazerFrame();</script>";
      }
      document.body.append(frame);
    } catch (e) {
      fail(e);
    }
  return Object.freeze({
    source,
    ready,
    get closed() {
      return closed;
    },
    get lastFailure() {
      return lastFailure;
    },
    getCurrentPrediction: read,
    recordScreenPosition: (t: WebGazerCalibrationTarget) => read(t),
    getCalibrationData: () =>
      exclusive(async () =>
        snapshotWebGazerCalibration(
          await request("calibration"),
          profile.limits.maxResultBytes,
          false,
        ),
      ),
    resetCalibration: () =>
      exclusive(async () => {
        if ((await request("reset")) !== null)
          throw new WebGazerError("format");
      }),
    metadata: () => structuredClone(profile),
    stats: () => Object.freeze({ submitted, completed, pending: busy }),
    close,
  });
}
