import {
  snapshotWebGazerFrame,
  snapshotWebGazerCalibration,
  wgNumber,
} from "./codec.js";
import {
  WebGazerError,
  type WebGazerCalibrationTarget,
  type WebGazerNativeFrame,
  type WebGazerProfile,
} from "./types.js";

/** Audited WebGazer3.5.3 public/runtime surface,not an arbitrary RPC dispatcher. */
export interface WebGazerSdk {
  params: Record<string, unknown>;
  begin(onFail?: () => void): Promise<unknown>;
  resume(): Promise<unknown>;
  pause(): unknown;
  end(): unknown;
  setGazeListener(
    listener: (data: unknown, elapsedTime: number) => void,
  ): unknown;
  clearGazeListener(): unknown;
  removeMouseEventListeners(): unknown;
  setRegression(name: string): unknown;
  saveDataAcrossSessions(enabled: boolean): unknown;
  applyKalmanFilter(enabled: boolean): unknown;
  recordScreenPosition(x: number, y: number, type: string): unknown;
  getTracker(): { getPositions(): unknown };
  getRegression(): { getData(): unknown[]; init(): unknown }[];
}
/** Owned realm resources. Tests can model the SDK lifetime without substituting a device implementation. */
export interface WebGazerEnvironment {
  cancelAnimationFrames(): void;
  stopTracks(): boolean;
  cameraPixels(): number;
}
export function webGazerEngine(
  sdk: WebGazerSdk,
  profile: WebGazerProfile,
  env: WebGazerEnvironment,
) {
  let closed = false,
    busy = false,
    started = false,
    inflight: Promise<unknown> | undefined,
    closePromise:
      | Promise<{ cameraTracksStopped: boolean; runtimeEndCalled: boolean }>
      | undefined;
  let callback: ((data: unknown, time: number) => void) | undefined;
  const check = () => {
    if (closed) throw new WebGazerError("closed");
  };
  sdk.setGazeListener((data, time) => {
    // recordScreenPosition must happen while SDK paused=false. Pause after the deliberate callback operation.
    try {
      if (!closed) callback?.(data, time);
    } finally {
      sdk.pause();
      sdk.removeMouseEventListeners();
    }
  });
  async function cycle(
    start: boolean,
    target?: Required<WebGazerCalibrationTarget>,
  ): Promise<WebGazerNativeFrame> {
    let native: WebGazerNativeFrame | undefined,
      failure: unknown,
      seen = false;
    callback = (prediction, time) => {
      if (seen) {
        failure = new WebGazerError("format");
        return;
      }
      seen = true;
      try {
        const pixels = env.cameraPixels();
        if (
          !Number.isSafeInteger(pixels) ||
          pixels < 1 ||
          pixels > profile.limits.maxInputPixels
        )
          throw new WebGazerError("capacity");
        const models = sdk.getRegression();
        if (models.length !== 1) throw new WebGazerError("unsupported");
        let calibration: WebGazerNativeFrame["calibration"] = null;
        if (target) {
          const before = models[0].getData().length;
          sdk.recordScreenPosition(target.x, target.y, target.eventType);
          calibration = {
            target,
            recordRequested: true,
            clickRowsBefore: before,
            clickRowsAfter: models[0].getData().length,
          };
        }
        // Startup warms the face model once;do not duplicate an unused eye-patch snapshot.
        if (!start)
          native = snapshotWebGazerFrame(
            {
              prediction,
              elapsedTimeMs: time,
              trackerPositions: sdk.getTracker().getPositions(),
              calibration,
            },
            profile.limits.maxResultBytes,
          );
        else wgNumber(time, 0);
      } catch (e) {
        failure = e;
      }
    };
    try {
      await (start ? sdk.begin(() => {}) : sdk.resume());
      check();
      if (failure) throw failure;
      if (!seen) throw new WebGazerError("backend");
      return native!;
    } finally {
      callback = undefined;
      sdk.pause();
      sdk.removeMouseEventListeners();
      env.cancelAnimationFrames();
    }
  }
  async function exclusive<T>(fn: () => Promise<T>): Promise<T> {
    check();
    if (busy) throw new WebGazerError("busy");
    busy = true;
    const p = Promise.resolve().then(fn);
    inflight = p;
    try {
      return await p;
    } finally {
      busy = false;
      inflight = undefined;
    }
  }
  return {
    start: () =>
      exclusive(async () => {
        if (started) throw new WebGazerError("busy");
        started = true;
        sdk.params.faceMeshSolutionPath = profile.runtime.solutionPath;
        sdk.params.camConstraints = {
          video: structuredClone(profile.video),
          audio: false,
        };
        sdk.params.showVideo = false;
        sdk.params.showVideoPreview = false;
        sdk.params.showFaceOverlay = false;
        sdk.params.showFaceFeedbackBox = false;
        sdk.params.showGazeDot = false;
        sdk.params.storingPoints = false;
        sdk.saveDataAcrossSessions(false);
        sdk.applyKalmanFilter(profile.applyKalmanFilter);
        sdk.setRegression(profile.regression);
        await cycle(true);
      }),
    read: (target?: Required<WebGazerCalibrationTarget>) =>
      exclusive(async () => {
        if (!started) throw new WebGazerError("backend");
        return cycle(false, target);
      }),
    calibration: () =>
      exclusive(async () => {
        const models = sdk.getRegression();
        if (models.length !== 1) throw new WebGazerError("unsupported");
        return snapshotWebGazerCalibration(
          models[0].getData(),
          profile.limits.maxResultBytes,
        );
      }),
    reset: () =>
      exclusive(async () => {
        sdk.getRegression().forEach((r) => r.init());
      }),
    close() {
      if (closePromise) return closePromise;
      closed = true;
      const stopped = env.stopTracks();
      closePromise = (async () => {
        // Acknowledge only after the SDK inference/startup actually settles. Parent may remove a stuck frame after its grace.
        try {
          await inflight;
        } catch {
          /* Preserve cleanup despite an acquisition failure. */
        }
        sdk.pause();
        sdk.removeMouseEventListeners();
        sdk.clearGazeListener();
        env.cancelAnimationFrames();
        let ended = false;
        try {
          sdk.end();
          ended = true;
        } catch {
          /* SDK may not have created DOM before permission/startup failed. */
        }
        return {
          cameraTracksStopped: env.stopTracks() && stopped,
          runtimeEndCalled: ended,
        };
      })();
      return closePromise;
    },
  };
}
