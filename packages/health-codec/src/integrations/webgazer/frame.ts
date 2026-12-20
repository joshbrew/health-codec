import { webGazerEngine, type WebGazerSdk } from "./engine.js";
import {
  wgObject,
  wgTransfers,
  wgViewport,
  wgTarget,
  webGazerConfig,
} from "./codec.js";
import { WebGazerError } from "./types.js";

const served = new WeakSet<Window>();
/** Explicit DOM-frame bootstrap. Importing this module is inert. Invoke only in an owned,same-origin child frame;not a Web Worker or the application document. */
export function serveWebGazerFrame(): void {
  if (
    typeof window === "undefined" ||
    window.parent === window ||
    served.has(window)
  )
    throw new WebGazerError("unsupported");
  served.add(window);
  let port: MessagePort | undefined,
    engine: ReturnType<typeof webGazerEngine> | undefined,
    closing = false,
    loading: Promise<void> | undefined;
  let maxInputPixels = 2073600;
  const tracks = new Set<MediaStreamTrack>(),
    rafs = new Set<number>(),
    originalRaf = window.requestAnimationFrame.bind(window),
    originalCancel = window.cancelAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => {
    const id = originalRaf((time) => {
      rafs.delete(id);
      callback(time);
    });
    rafs.add(id);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    rafs.delete(id);
    originalCancel(id);
  };
  const cancelAnimationFrames = () => {
    for (const id of rafs) originalCancel(id);
    rafs.clear();
  };
  const stopTracks = () => {
    let ok = true;
    for (const track of tracks) {
      try {
        track.stop();
      } catch {
        ok = false;
      }
      tracks.delete(track);
    }
    return ok;
  };
  const media = navigator.mediaDevices;
  if (media?.getUserMedia) {
    const original = media.getUserMedia.bind(media);
    media.getUserMedia = async (constraints) => {
      const stream = await original(constraints);
      for (const track of stream.getTracks()) tracks.add(track);
      if (closing) {
        stopTracks();
        throw new WebGazerError("closed");
      }
      for (const track of stream.getVideoTracks()) {
        const { width, height } = track.getSettings();
        if (
          width !== undefined &&
          height !== undefined &&
          width * height > maxInputPixels
        ) {
          stopTracks();
          throw new WebGazerError("capacity");
        }
      }
      return stream;
    };
  }
  const send = (id: number, value: unknown) =>
    port?.postMessage({ id, value }, wgTransfers(value));
  const fail = (id: number, e: unknown) =>
    port?.postMessage({
      id,
      error: e instanceof WebGazerError ? e.code : "backend",
    });
  let lastId = -1;
  const receive = async (event: MessageEvent) => {
    let id = -1;
    try {
      const v = wgObject(event.data);
      id = v.id as number;
      if (
        !Number.isSafeInteger(id) ||
        id <= lastId ||
        Object.keys(v).some(
          (k) => !["id", "op", "config", "viewport", "target"].includes(k),
        )
      )
        throw new WebGazerError("format");
      lastId = id;
      if (v.op === "close") {
        if (closing) throw new WebGazerError("closed");
        closing = true;
        stopTracks();
        if (loading) await loading.catch(() => {});
        const report = engine
          ? await engine.close()
          : { cameraTracksStopped: stopTracks(), runtimeEndCalled: false };
        cancelAnimationFrames();
        send(id, report);
        port?.close();
        return;
      }
      if (closing) throw new WebGazerError("closed");
      if (v.op === "init") {
        if (loading) throw new WebGazerError("busy");
        loading = (async () => {
          const c = webGazerConfig(v.config as never);
          maxInputPixels = c.profile.limits.maxInputPixels;
          // Models and WASM are supplied by the explicit unmodified host runtime,not this package.
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = c.profile.runtime.scriptUrl;
            script.onload = () => resolve();
            script.onerror = () => reject(new WebGazerError("backend"));
            document.head.append(script);
          });
          if (closing) return;
          const sdk = (window as unknown as { webgazer?: WebGazerSdk })
            .webgazer;
          if (
            !sdk ||
            ![
              "begin",
              "resume",
              "pause",
              "end",
              "setGazeListener",
              "clearGazeListener",
              "removeMouseEventListeners",
              "setRegression",
              "saveDataAcrossSessions",
              "applyKalmanFilter",
              "recordScreenPosition",
              "getTracker",
              "getRegression",
            ].every(
              (k) =>
                typeof (sdk as unknown as Record<string, unknown>)[k] ===
                "function",
            )
          )
            throw new WebGazerError("unsupported");
          engine = webGazerEngine(sdk, c.profile, {
            cancelAnimationFrames,
            stopTracks,
            cameraPixels: () => {
              const video = document.getElementById(
                sdk.params.videoElementId as string,
              ) as HTMLVideoElement | null;
              return (video?.videoWidth ?? 0) * (video?.videoHeight ?? 0);
            },
          });
          await engine.start();
        })();
        await loading;
        if (!closing) send(id, null);
        return;
      }
      if (!engine || !loading) throw new WebGazerError("backend");
      await loading;
      if (v.op === "read" || v.op === "calibrate") {
        const viewport = wgViewport(v.viewport);
        // Never quietly map a parent viewport to a differently sized SDK canvas/window.
        if (
          viewport.width !== window.innerWidth ||
          viewport.height !== window.innerHeight
        )
          throw new WebGazerError("format");
        const target =
          v.op === "calibrate" ? wgTarget(v.target, viewport) : undefined;
        const result = await engine.read(target);
        if (!closing) send(id, result);
      } else if (v.op === "calibration") send(id, await engine.calibration());
      else if (v.op === "reset") {
        await engine.reset();
        send(id, null);
      } else throw new WebGazerError("unsupported");
    } catch (e) {
      if (!closing) fail(id, e);
    }
  };
  const connect = (event: MessageEvent) => {
    if (
      port ||
      event.source !== window.parent ||
      (event.origin !== window.location.origin &&
        event.origin !== new URL(document.baseURI).origin) ||
      event.data !== "health-codec:webgazer:connect" ||
      event.ports.length !== 1
    )
      return;
    port = event.ports[0];
    window.removeEventListener("message", connect);
    port.onmessage = receive;
    port.start();
  };
  window.addEventListener("message", connect);
  window.addEventListener(
    "pagehide",
    () => {
      closing = true;
      stopTracks();
      cancelAnimationFrames();
      port?.close();
    },
    { once: true },
  );
  window.parent.postMessage(
    "health-codec:webgazer:available",
    new URL(document.baseURI).origin,
  );
}
