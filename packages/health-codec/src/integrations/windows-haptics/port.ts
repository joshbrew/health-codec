import {
  createHapticsMessagePortHost,
  type HapticsMessagePort,
  type HapticsMessagePortHost,
  type HapticsPortSpec,
} from "../../local/haptics-port.js";
import { assertHapticsSignal } from "../../local/haptics-request.js";
import { parseBoundedJson } from "../../files/json.js";
import {
  windowsHapticsFields as fields,
  windowsHapticsPlay,
  integer,
} from "./request.js";
import { WindowsInputHapticsError as E } from "./types.js";
export interface WindowsInputHapticsPort extends HapticsMessagePort {}
export interface WindowsInputHapticsPortHost<
  P extends WindowsInputHapticsPort = WindowsInputHapticsPort,
> extends HapticsMessagePortHost<P> {
  readonly protocol: "windows-input-haptics";
}
/** Structural chrome.webview API. The caller's native extensions remain available on the accepted host. */
export interface WindowsInputWebView {
  postMessage(message: string): void;
  addEventListener(
    type: "message",
    listener: (event: MessageEvent) => void,
  ): void;
  removeEventListener(
    type: "message",
    listener: (event: MessageEvent) => void,
  ): void;
}
export interface WindowsInputWebViewHost<
  W extends WindowsInputWebView = WindowsInputWebView,
> extends WindowsInputHapticsPortHost {
  readonly webview: W;
}
export interface WindowsInputHapticsBootstrap {
  readonly closed: boolean;
  close(): void;
}
export interface WindowsInputHapticsBootstrapOptions<
  W extends WindowsInputWebView = WindowsInputWebView,
> {
  /** Omit to use this top frame's chrome.webview. Does not import a WebView SDK. */
  readonly webview?: W;
  readonly signal?: AbortSignal;
  /** Native arm-to-offer budget;default10s. No timer runs while idle. */
  readonly transferTimeoutMs?: number;
  readonly onHost: (host: WindowsInputWebViewHost<W>) => void | Promise<void>;
  readonly onError?: (error: unknown) => void;
}
const channel = "health-codec.windows-input-haptics",
  armName = "__healthCodecWindowsInputBootstrap",
  prefix = (token: string) =>
    '{"channel":"' + channel + '","token":"' + token + '",';
function capture(method: string, input: unknown) {
  if (method === "open") {
    fields(input, []);
    return {};
  }
  if (!["play", "stop", "snapshot", "close"].includes(method))
    throw new E("input");
  const r = fields(
    input,
    method === "play" ? ["session", "cue", "expiresAtMs"] : ["session"],
  );
  if (
    typeof r.session !== "string" ||
    !r.session.length ||
    r.session.length > 256
  )
    throw new E("input");
  if (method !== "play") return { session: r.session };
  if (!integer(r.expiresAtMs, 0, Number.MAX_SAFE_INTEGER)) throw new E("input");
  return {
    session: r.session,
    cue: windowsHapticsPlay(r.cue),
    expiresAtMs: r.expiresAtMs,
  };
}
const spec: HapticsPortSpec = Object.freeze({
  protocol: "windows-input-haptics",
  channel,
  armName,
  maxUnits: 1048576,
  maxValues: 131072,
  maxDepth: 16,
  capture,
  error: E,
});
/** Bind one explicitly supplied port/token. Shared protocol engine has15 ordinary credits and a reserved close.
 * Same port/token returns its same host,including a closed tombstone. Rebinding a used port throws busy.
 * Disconnect the device for native stop/release acknowledgement before closing this transport.
 */
export function createWindowsInputHapticsPortHost<
  P extends WindowsInputHapticsPort,
>(port: P, token: string): WindowsInputHapticsPortHost<P> {
  return createHapticsMessagePortHost(
    port,
    token,
    spec,
  ) as WindowsInputHapticsPortHost<P>;
}
function bootstrap<W extends WindowsInputWebView>(
  window: Window,
  options: WindowsInputHapticsBootstrapOptions<W>,
  once: boolean,
): WindowsInputHapticsBootstrap {
  const o = fields(options, [
      "webview",
      "signal",
      "transferTimeoutMs",
      "onHost",
      "onError",
    ]),
    signal = options.signal,
    ms = o.transferTimeoutMs ?? 10000;
  assertHapticsSignal(signal, () => new E("input"));
  if (
    !window ||
    window.top !== window ||
    typeof options.onHost !== "function" ||
    (options.onError !== undefined && typeof options.onError !== "function") ||
    !integer(ms, 1, 60000)
  )
    throw new E("input");
  if (signal?.aborted) throw new E("aborted");
  if (Object.hasOwn(window, armName)) throw new E("busy");
  const webview =
    options.webview ??
    (window as unknown as { chrome?: { webview?: W } }).chrome?.webview;
  if (
    !webview ||
    !["postMessage", "addEventListener", "removeEventListener"].every(
      (k) =>
        typeof (webview as unknown as Record<string, unknown>)[k] ===
        "function",
    )
  )
    throw new E("unavailable");
  let closed = false,
    sealed = false,
    token: string | undefined,
    current: WindowsInputWebViewHost<W> | undefined,
    timer: ReturnType<typeof setTimeout> | undefined;
  const report = (error: unknown) => {
    try {
      void Promise.resolve(options.onError?.(error)).catch(() => {});
    } catch {}
  };
  function unlisten() {
    sealed = true;
    clearTimeout(timer);
    timer = undefined;
    webview!.removeEventListener("message", offer);
    if ((window as unknown as Record<string, unknown>)[armName] === arm)
      delete (window as unknown as Record<string, unknown>)[armName];
  }
  function close() {
    if (closed) return;
    closed = true;
    unlisten();
    window.removeEventListener("pagehide", gone);
    signal?.removeEventListener("abort", aborted);
    current?.close();
  }
  const gone = () => {
      close();
      report(new E("closed"));
    },
    aborted = () => {
      close();
      report(new E("aborted"));
    };
  const arm = (value: unknown) => {
    if (
      closed ||
      sealed ||
      token !== undefined ||
      typeof value !== "string" ||
      !/^[a-zA-Z0-9-]{16,80}$/.test(value)
    )
      return false;
    token = value;
    timer = setTimeout(() => {
      token = undefined;
      timer = undefined;
      report(new E("deadline"));
      if (once) close();
    }, ms);
    return true;
  };
  const offer = (event: MessageEvent) => {
    if (
      closed ||
      sealed ||
      !token ||
      typeof event.data !== "string" ||
      event.data.length > 256
    )
      return;
    let r: Record<string, unknown>;
    try {
      r = parseBoundedJson(event.data, 8, 2, () => new E("protocol")) as Record<
        string,
        unknown
      >;
    } catch {
      return;
    }
    if (
      r.channel !== channel ||
      r.token !== token ||
      r.type !== "port" ||
      Object.keys(r).some((k) => !["channel", "token", "type"].includes(k))
    )
      return;
    const owned = token;
    token = undefined;
    clearTimeout(timer);
    timer = undefined;
    current?.close();
    const events = new EventTarget();
    let portClosed = false;
    const receive = (e: MessageEvent) => {
      const data = e.data;
      if (typeof data === "string") {
        const bound =
          /^\{"channel":"health-codec\.windows-input-haptics","token":"([a-zA-Z0-9-]{16,80})",/.exec(
            data,
          );
        if (bound && bound[1] !== owned) return;
        if (data === prefix(owned) + '"type":"port"}') return;
      }
      const message = new Event("message");
      Object.defineProperty(message, "data", { value: data });
      events.dispatchEvent(message);
    };
    const port: WindowsInputHapticsPort = {
      postMessage: (data) => webview.postMessage(data),
      start() {
        webview.addEventListener("message", receive);
      },
      close() {
        if (portClosed) return;
        portClosed = true;
        webview.removeEventListener("message", receive);
      },
      addEventListener: (type, listener) =>
        events.addEventListener(type, listener),
      removeEventListener: (type, listener) =>
        events.removeEventListener(type, listener),
    };
    try {
      const base = createWindowsInputHapticsPortHost(port, owned),
        host = Object.freeze({
          webview,
          port: base.port,
          protocol: base.protocol,
          signal: base.signal,
          get closed() {
            return base.closed;
          },
          close: base.close,
          request: base.request,
        }) as WindowsInputWebViewHost<W>;
      current = host;
      if (once) {
        unlisten();
        host.signal.addEventListener("abort", close, { once: true });
      }
      try {
        void Promise.resolve(options.onHost(host)).catch((error) => {
          host.close();
          report(error);
        });
      } catch (error) {
        host.close();
        report(error);
      }
    } catch (error) {
      port.close();
      close();
      report(error);
    }
  };
  Object.defineProperty(window, armName, { value: arm, configurable: true });
  webview.addEventListener("message", offer);
  window.addEventListener("pagehide", gone, { once: true });
  signal?.addEventListener("abort", aborted, { once: true });
  if (signal?.aborted) aborted();
  return Object.freeze({
    get closed() {
      return closed;
    },
    close,
  });
}
/** Install before native OfferAsync. Native arms only the trusted top frame,then offers its channel.
 * Callback failure closes the host;native lifecycle loss requires a fresh explicit offer. No playback replay.
 */
export function installWindowsInputHapticsBootstrap<
  W extends WindowsInputWebView = WindowsInputWebView,
>(
  window: Window,
  options: WindowsInputHapticsBootstrapOptions<W>,
): WindowsInputHapticsBootstrap {
  return bootstrap(window, options, false);
}
/** One-shot native handoff;default10s. Retains accepted host's page/abort lifetime and concrete WebView type. */
export function waitForWindowsInputHapticsHost<
  W extends WindowsInputWebView = WindowsInputWebView,
>(
  window: Window,
  options: {
    readonly webview?: W;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
  } = {},
): Promise<WindowsInputWebViewHost<W>> {
  return new Promise((resolve, reject) => {
    let binding: WindowsInputHapticsBootstrap | undefined,
      timer: ReturnType<typeof setTimeout> | undefined,
      done = false;
    try {
      const o = fields(options, ["webview", "signal", "timeoutMs"]),
        ms = o.timeoutMs ?? 10000;
      if (!integer(ms, 1, 60000)) throw new E("input");
      timer = setTimeout(() => {
        if (!done) {
          done = true;
          binding?.close();
          reject(new E("deadline"));
        }
      }, ms);
      binding = bootstrap(
        window,
        {
          webview: options.webview,
          signal: options.signal,
          transferTimeoutMs: ms,
          onHost: (host) => {
            if (done) {
              host.close();
              return;
            }
            done = true;
            clearTimeout(timer);
            resolve(host);
          },
          onError: (error) => {
            if (!done) {
              done = true;
              clearTimeout(timer);
              binding?.close();
              reject(error);
            }
          },
        },
        true,
      );
    } catch (error) {
      clearTimeout(timer);
      reject(error);
    }
  });
}
