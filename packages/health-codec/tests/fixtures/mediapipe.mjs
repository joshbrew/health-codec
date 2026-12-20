import { mediaPipeConfig } from "../../dist/local/mediapipe.js";
export const source = {
  targetUserId: "owner",
  connectionId: "test",
  deviceId: "camera",
  transport: "browser",
};
export const runtime = {
  moduleUrl: "https://host.invalid/vision_bundle.mjs",
  wasmRoot: "https://host.invalid/wasm",
  modelAssetPath: "https://host.invalid/model.task",
};
export const point = () => ({ x: -0, y: 1.2, z: NaN, visibility: 0.7 });
export const category = () => ({
  score: 0.9,
  index: -1,
  categoryName: "native",
  displayName: "original",
});
export function result(task) {
  const landmarks = [[point()]],
    worldLandmarks = [[point()]],
    handedness = [[category()]];
  if (task === "pose") return { landmarks, worldLandmarks };
  if (task === "hand")
    return { landmarks, worldLandmarks, handedness, handednesses: handedness };
  if (task === "gesture")
    return {
      landmarks,
      worldLandmarks,
      handedness,
      handednesses: handedness,
      gestures: [[category()]],
    };
  if (task === "face")
    return {
      faceLandmarks: landmarks,
      faceBlendshapes: [
        { headIndex: 0, headName: "", categories: [category()] },
      ],
      facialTransformationMatrixes: [
        { rows: 2, columns: 2, data: [1, 0, 0, 1] },
      ],
    };
  return {
    faceLandmarks: landmarks,
    faceBlendshapes: [],
    poseLandmarks: landmarks,
    poseWorldLandmarks: worldLandmarks,
    poseSegmentationMasks: [],
    leftHandLandmarks: landmarks,
    leftHandWorldLandmarks: worldLandmarks,
    rightHandLandmarks: landmarks,
    rightHandWorldLandmarks: worldLandmarks,
  };
}
export const frame = (timestampMs = 1) => ({
  image: { width: 3, height: 2, data: new Uint8ClampedArray(24) },
  timestampMs,
});
export class FakeWorker {
  listeners = new Map();
  terminated = false;
  messages = [];
  sequence = 0;
  constructor(mode = "normal") {
    this.mode = mode;
  }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
  }
  removeEventListener(type, fn) {
    this.listeners.get(type)?.delete(fn);
  }
  emit(data) {
    for (const fn of this.listeners.get("message") ?? []) fn({ data });
  }
  postMessage(value, transfer = []) {
    const m = structuredClone(value, { transfer });
    this.messages.push(m);
    const send = (v, error = null) =>
      queueMicrotask(() => this.emit({ id: m.id, value: v, error }));
    if (m.method === "init") {
      this.profile = m.args.profile;
      this.source = m.args.source;
      if (this.mode === "startup-hang") return;
      send({ task: this.profile.task, initialized: true });
    } else if (m.method === "close") {
      if (this.mode === "close-hang") return;
      send({ taskClosed: this.mode !== "close-fail" });
    } else if (m.method === "infer") {
      if (this.mode === "infer-hang") return;
      const reading = {
        source:
          this.mode === "wrong-owner"
            ? { ...this.source, targetUserId: "other" }
            : this.source,
        task: this.profile.task,
        kind: "model-inference",
        sequence: this.mode === "replay" ? 0 : this.sequence++,
        input: m.args.input,
        result: result(this.profile.task),
      };
      if (this.mode === "masks")
        reading.result.segmentationMasks = [
          {
            width: 2,
            height: 2,
            interpolateValues: null,
            storage: "float32",
            data: Float32Array.of(0, 0.2, 0.8, 1),
          },
        ];
      send(reading);
    }
  }
  terminate() {
    this.terminated = true;
  }
}
export function options(task = "pose", extra = {}) {
  return {
    task,
    source,
    runtime,
    workerFactory: () => new FakeWorker(),
    timeoutMs: 500,
    closeTimeoutMs: 10,
    ...extra,
  };
}
