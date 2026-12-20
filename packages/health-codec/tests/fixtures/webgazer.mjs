export const source = {
  targetUserId: "owner",
  connectionId: "browser",
  deviceId: "camera",
  transport: "browser",
};
export const options = () => ({
  source,
  runtime: {
    scriptUrl: "https://host.test/webgazer.js",
    solutionPath: "https://host.test/mediapipe/face_mesh",
  },
});
export function eye() {
  return {
    imagex: -1,
    imagey: 2,
    width: 2,
    height: 1,
    patch: {
      width: 2,
      height: 1,
      data: Uint8ClampedArray.from([0, 32, 64, 255, 9, 8, 7, 255]),
      colorSpace: "srgb",
    },
  };
}
export function features() {
  return { left: eye(), right: eye() };
}
export function native(prediction = true) {
  return {
    prediction: prediction
      ? { x: -0, y: 1.2, eyeFeatures: features(), all: [{ x: -0, y: 1.2 }] }
      : null,
    elapsedTimeMs: 13.25,
    trackerPositions: [[1, 2, 3]],
    calibration: null,
  };
}
export function fakeSdk() {
  let listener,
    paused = true,
    rows = [],
    resolveCycle,
    prediction = null;
  const calls = {
    begin: 0,
    resume: 0,
    pause: 0,
    end: 0,
    removeMouse: 0,
    rafCancel: 0,
    stopTracks: 0,
    record: 0,
    recordWhilePaused: 0,
  };
  const model = {
    getData: () => rows,
    init() {
      rows = [];
    },
  };
  const sdk = {
    params: {},
    setGazeListener(fn) {
      listener = fn;
    },
    clearGazeListener() {
      listener = undefined;
    },
    pause() {
      paused = true;
      calls.pause++;
    },
    removeMouseEventListeners() {
      calls.removeMouse++;
    },
    saveDataAcrossSessions(v) {
      sdk.params.saveDataAcrossSessions = v;
    },
    applyKalmanFilter(v) {
      sdk.params.applyKalmanFilter = v;
    },
    setRegression(v) {
      sdk.regression = v;
    },
    getRegression: () => [model],
    getTracker: () => ({ getPositions: () => [[1, 2, 3]] }),
    recordScreenPosition(x, y, type) {
      calls.record++;
      if (paused) {
        calls.recordWhilePaused++;
        return;
      }
      if (type === "click") {
        rows.push({ eyes: features(), screenPos: [x, y], type });
        if (rows.length > 50) rows.shift();
      }
    },
    async begin() {
      calls.begin++;
      paused = false;
      await cycle();
    },
    async resume() {
      calls.resume++;
      paused = false;
      await cycle();
    },
    end() {
      calls.end++;
    },
    delay: false,
    duplicate: false,
    setPrediction(v) {
      prediction = v;
    },
    release() {
      resolveCycle?.();
    },
  };
  async function cycle() {
    if (sdk.delay) await new Promise((r) => (resolveCycle = r));
    listener?.(prediction, 13.25);
    if (sdk.duplicate) listener?.(prediction, 14);
  }
  const env = {
    cameraPixels: () => 640 * 480,
    cancelAnimationFrames() {
      calls.rafCancel++;
    },
    stopTracks() {
      calls.stopTracks++;
      return true;
    },
  };
  return { sdk, env, calls, model };
}
