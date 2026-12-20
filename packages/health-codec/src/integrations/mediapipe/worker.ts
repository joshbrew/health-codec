import {
  MediaPipeError,
  type MediaPipeTask,
  type MediaPipeProfile,
  type MediaPipeOptions,
} from "./types.js";
import {
  mediaPipeConfig,
  mpObject,
  mpInt,
  mpView,
  snapshotMediaPipeResult,
} from "./codec.js";
export interface MediaPipeWorkerPort {
  postMessage(value: unknown, transfer?: Transferable[]): void;
  onMessage(listener: (value: unknown) => void): void;
}
const classes = {
  pose: "PoseLandmarker",
  hand: "HandLandmarker",
  face: "FaceLandmarker",
  holistic: "HolisticLandmarker",
  gesture: "GestureRecognizer",
} as const;
/** Original task boundary. No imports/models/WASM until init;only this worker owns the task and its input frames. */
export function startMediaPipeWorker(port: MediaPipeWorkerPort) {
  let profile: MediaPipeProfile | undefined,
    source: MediaPipeOptions["source"],
    task: any,
    opening: Promise<void> | undefined,
    closing = false,
    busy = false,
    sequence = 0,
    lastTime = -1;
  const reply = (
    id: number,
    value: unknown,
    error: string | null = null,
    transfer: Transferable[] = [],
  ) =>
    port.postMessage(
      { id, value, error: error ? { code: error } : null },
      transfer,
    );
  const stop = () => {
    if (task) {
      task.close();
      task = undefined;
    }
  };
  async function init(args: unknown) {
    const a = mpObject(args, ["profile", "source"]),
      p = mpObject(a.profile, [
        "kind",
        "task",
        "sdkContract",
        "observedSdkVersion",
        "runtime",
        "runningMode",
        "clockId",
        "options",
        "limits",
      ]);
    profile = mediaPipeConfig({
      source: a.source,
      task: p.task,
      runtime: p.runtime,
      options: p.options,
      runningMode: p.runningMode,
      clockId: p.clockId,
      ...mpObject(p.limits, [
        "maxInputPixels",
        "maxResultBytes",
        "timeoutMs",
        "closeTimeoutMs",
      ]),
    } as unknown as MediaPipeOptions);
    source = a.source as MediaPipeOptions["source"];
    if (
      p.kind !== "model-inference" ||
      p.sdkContract !== profile.sdkContract ||
      p.observedSdkVersion !== null
    )
      throw new MediaPipeError("input");
    if (typeof OffscreenCanvas !== "function")
      throw new MediaPipeError("unsupported");
    const sdk = await import(/* @vite-ignore */ profile.runtime.moduleUrl);
    if (closing) return;
    // Module workers use the module WASM loader. Its SDK implementation assumes SIMD.
    if (!(await sdk.FilesetResolver.isSimdSupported()))
      throw new MediaPipeError("unsupported");
    const files = await sdk.FilesetResolver.forVisionTasks(
      profile.runtime.wasmRoot,
      true,
    );
    if (closing) return;
    const ctor = sdk[classes[profile.task]];
    if (typeof ctor?.createFromOptions !== "function")
      throw new MediaPipeError("unsupported");
    task = await ctor.createFromOptions(files, {
      ...profile.options,
      runningMode: profile.runningMode,
      baseOptions: {
        modelAssetPath: profile.runtime.modelAssetPath,
        delegate: profile.runtime.delegate,
      },
      canvas: new OffscreenCanvas(1, 1),
    });
    if (closing) {
      stop();
      return;
    }
  }
  port.onMessage((value) => {
    let id = -1,
      method = "";
    try {
      const m = mpObject(value, ["id", "method", "args"]);
      id = mpInt(m.id, 1, Number.MAX_SAFE_INTEGER);
      method = String(m.method);
      if (method === "close") {
        closing = true;
        void (async () => {
          try {
            await opening?.catch(() => {});
            stop();
            reply(id, { taskClosed: true });
          } catch {
            reply(id, { taskClosed: false }, "backend");
          }
        })();
        return;
      }
      if (closing) throw new MediaPipeError("closed");
      if (method === "init") {
        if (opening || profile) throw new MediaPipeError("busy");
        opening = init(m.args);
        void opening
          .then(() => {
            if (!closing) reply(id, { task: profile!.task, initialized: true });
          })
          .catch((e) => {
            if (!closing)
              reply(id, null, e instanceof MediaPipeError ? e.code : "backend");
          });
        return;
      }
      if (method !== "infer" || !profile || !task)
        throw new MediaPipeError("unsupported");
      if (busy) throw new MediaPipeError("busy");
      busy = true;
      const args = mpObject(m.args, ["image", "input"]),
        input = mpObject(args.input, [
          "timestampMs",
          "clockId",
          "width",
          "height",
          "rotationDegrees",
        ]);
      let image = args.image;
      try {
        if (
          typeof input.timestampMs !== "number" ||
          !Number.isFinite(input.timestampMs) ||
          input.timestampMs < 0 ||
          input.clockId !== profile.clockId ||
          (profile.runningMode === "VIDEO" && input.timestampMs <= lastTime)
        )
          throw new MediaPipeError("input");
        const width = mpInt(input.width, 1, 8192),
          height = mpInt(input.height, 1, 8192);
        if (width * height > profile.limits.maxInputPixels)
          throw new MediaPipeError("capacity");
        if (
          typeof input.rotationDegrees !== "number" ||
          !Number.isSafeInteger(input.rotationDegrees) ||
          input.rotationDegrees % 90
        )
          throw new MediaPipeError("input");
        if (
          (typeof ImageBitmap === "function" && image instanceof ImageBitmap) ||
          (typeof VideoFrame === "function" && image instanceof VideoFrame)
        ) {
          const f = image as ImageBitmap | VideoFrame;
          if (
            ("displayWidth" in f ? f.displayWidth : f.width) !== width ||
            ("displayHeight" in f ? f.displayHeight : f.height) !== height
          )
            throw new MediaPipeError("ownership");
        } else {
          const rgba = mpObject(image, ["width", "height", "data"]);
          mpView(rgba.data, Uint8ClampedArray);
          if (
            rgba.width !== width ||
            rgba.height !== height ||
            !(rgba.data instanceof Uint8ClampedArray) ||
            rgba.data.length !== width * height * 4 ||
            !(rgba.data.buffer instanceof ArrayBuffer) ||
            rgba.data.byteOffset !== 0 ||
            rgba.data.byteLength !== rgba.data.buffer.byteLength
          )
            throw new MediaPipeError("format");
          image = new ImageData(
            rgba.data as Uint8ClampedArray<ArrayBuffer>,
            width,
            height,
          );
        }
        lastTime = input.timestampMs;
        const imageOptions = { rotationDegrees: input.rotationDegrees };
        let result: unknown;
        if (profile.task === "pose" || profile.task === "holistic") {
          let count = 0;
          const callback = (value: unknown) => {
            if (++count !== 1) throw new MediaPipeError("format");
            result = snapshotMediaPipeResult(profile!, value, true);
          };
          if (profile.runningMode === "VIDEO")
            task.detectForVideo(
              image,
              input.timestampMs,
              imageOptions,
              callback,
            );
          else task.detect(image, imageOptions, callback);
          if (count !== 1) throw new MediaPipeError("backend");
        } else {
          const method =
            profile.task === "gesture"
              ? profile.runningMode === "VIDEO"
                ? "recognizeForVideo"
                : "recognize"
              : profile.runningMode === "VIDEO"
                ? "detectForVideo"
                : "detect";
          const native =
            profile.runningMode === "VIDEO"
              ? task[method](image, input.timestampMs, imageOptions)
              : task[method](image, imageOptions);
          result = snapshotMediaPipeResult(profile, native, true);
        }
        const transfer: Transferable[] = [];
        const r = result as Record<string, unknown>;
        for (const key of ["segmentationMasks", "poseSegmentationMasks"])
          for (const mask of (r[key] ?? []) as { data: Float32Array }[])
            transfer.push(mask.data.buffer as ArrayBuffer);
        reply(
          id,
          {
            source,
            task: profile.task,
            kind: "model-inference",
            sequence: sequence++,
            input,
            result,
          },
          null,
          transfer,
        );
      } finally {
        if (
          (typeof ImageBitmap === "function" &&
            args.image instanceof ImageBitmap) ||
          (typeof VideoFrame === "function" && args.image instanceof VideoFrame)
        )
          (args.image as ImageBitmap).close();
        busy = false;
      }
    } catch (e) {
      reply(id, null, e instanceof MediaPipeError ? e.code : "backend");
    }
  });
}
