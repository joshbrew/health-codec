import { createHealthApi } from "../dist/api/index.js";
import {
  webGazerDevice,
  createWebGazer,
  type WebGazerReading,
  type WebGazerCalibrationSample,
} from "../dist/local/webgazer.js";
import { serveWebGazerFrame } from "../dist/local/webgazer-frame.js";
const source = {
  targetUserId: "owner",
  connectionId: "camera",
  deviceId: "webcam",
  transport: "browser",
};
const runtime = {
  scriptUrl: "https://app/optional/webgazer.js",
  solutionPath: "https://app/optional/mediapipe/face_mesh",
};
const gaze = createHealthApi({
  gaze: webGazerDevice({
    source,
    runtime,
    regression: "weightedRidge",
    video: { width: { ideal: 640 }, frameRate: { max: 15 } },
  }),
}).device("gaze");
await gaze.start({});
const r = await gaze.getGaze();
if (r.status === "ok") {
  const reading: WebGazerReading = r.data.gaze;
  const prediction: number | undefined = reading.prediction?.x;
  const bytes: Uint8ClampedArray | undefined =
    reading.prediction?.eyeFeatures.left.patch.data;
  const time: number = reading.elapsedTimeMs;
  // @ts-expect-error WebGazer provides no native confidence.
  reading.prediction?.confidence;
  void [prediction, bytes, time];
}
const native = gaze.api.connection();
await native.recordScreenPosition({ x: 200, y: 150, eventType: "click" });
const log: readonly WebGazerCalibrationSample[] =
  await native.getCalibrationData();
const xy: readonly [number, number] = log[0].screenPos;
await native.resetCalibration();
// @ts-expect-error Gaze camera does not offer measured pupil diameter,ECG,or EEG.
gaze.getEeg();
// @ts-expect-error One canonical native surface.
gaze.specific;
// @ts-expect-error Unsupported upstream worker dialect is not silently enabled.
createWebGazer({ source, runtime, regression: "threadedRidge" });
// @ts-expect-error Explicit typed calibration uses native click/move only.
native.recordScreenPosition({ x: 1, y: 2, eventType: "fixation" });
// @ts-expect-error SDK is provided by a host bundle URL,not an eagerly imported global singleton.
webGazerDevice({ source, runtime: { sdk: {} } });
void [serveWebGazerFrame, xy];
