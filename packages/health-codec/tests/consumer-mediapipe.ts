import { createHealthApi } from "../dist/api/index.js";
import {
  mediaPipeDevice,
  createMediaPipe,
  mediaPipeCamera,
  type MediaPipeFrameSource,
  type MediaPipeMask,
} from "../dist/local/mediapipe.js";
const source = {
  targetUserId: "owner",
  connectionId: "session",
  deviceId: "camera",
  transport: "browser",
};
const runtime = {
  moduleUrl: "https://host/vision_bundle.mjs",
  wasmRoot: "https://host/wasm",
  modelAssetPath: "https://host/pose.task",
};
declare const frames: MediaPipeFrameSource;
const pose = createHealthApi({
  body: mediaPipeDevice({
    task: "pose",
    source,
    runtime,
    frames,
    options: { outputSegmentationMasks: true },
  }),
}).device("body");
await pose.start({});
const p = await pose.getActivity();
if (p.status === "ok") {
  const x: number = p.data.activity.result.landmarks[0][0].x;
  const presence: number | undefined =
    p.data.activity.result.landmarks[0][0].presence;
  const task: "pose" = p.data.activity.task;
  void [x, presence, task];
}
const masks = await pose.getImaging();
if (masks.status === "ok") {
  const mask: MediaPipeMask = masks.data.imaging.masks[0];
  const interpolation: boolean | null = mask.interpolateValues;
  void interpolation;
}
const hands = createHealthApi({
  hand: mediaPipeDevice({ task: "hand", source, runtime, frames }),
}).device("hand");
const h = await hands.getActivity();
if (h.status === "ok") {
  const handedness: string =
    h.data.activity.result.handedness[0][0].categoryName;
  void handedness;
}
// @ts-expect-error Hand landmark task does not offer pose segmentation.
hands.getImaging();
// @ts-expect-error Landmarks are not measured accelerometer samples.
pose.getAccelerometer();
const native = createMediaPipe({
  task: "face",
  source,
  runtime,
  options: { outputFacialTransformationMatrixes: true },
});
const r = await native.infer({
  image: { width: 1, height: 1, data: new Uint8ClampedArray(4) },
  timestampMs: 1,
});
const matrix: number = r.result.facialTransformationMatrixes[0].data[0];
void matrix;
// @ts-expect-error Face task options do not include pose subjects.
createMediaPipe({ task: "face", source, runtime, options: { numPoses: 2 } });
// @ts-expect-error Model outputs are task-specific,not a universal guessed schema.
r.result.worldLandmarks;
const camera: MediaPipeFrameSource = mediaPipeCamera({
  facingMode: "user",
  width: { ideal: 640 },
  frameRate: { max: 15 },
});
void camera;
import type { MediaPipeReading } from "../dist/local/mediapipe.js";
declare const heterogeneous: MediaPipeReading;
if (heterogeneous.task === "face") {
  const nativeFaceMatrix: number =
    heterogeneous.result.facialTransformationMatrixes[0].data[0];
  void nativeFaceMatrix;
}
if (heterogeneous.task === "gesture") {
  const categoryIndex: number = heterogeneous.result.gestures[0][0].index;
  void categoryIndex;
}
