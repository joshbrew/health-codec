/** Explicit optional real-browser acceptance of the packaged API with host-provided dev-only models/tools. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const toolsRoot = resolve(process.argv[2]),
  assetsRoot = resolve(process.argv[3]);
const { chromium } = await import(
  pathToFileURL(resolve(toolsRoot, "node_modules/playwright-core/index.mjs"))
);
let distRoot = fileURLToPath(
  new URL("./node_modules/health-codec/dist", import.meta.url),
);
try {
  await stat(distRoot);
} catch {
  distRoot = fileURLToPath(new URL("../dist", import.meta.url));
}
const roots = { dist: distRoot, assets: assetsRoot };
let requests = 0;
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, "http://local").pathname;
    if (pathname === "/favicon.ico") {
      res.writeHead(204);
      res.end();
      return;
    }
    if (pathname === "/") {
      res.setHeader("Content-Type", "text/html");
      res.end("<!doctype html><title>MediaPipe package acceptance</title>");
      return;
    }
    const [, kind, ...parts] = pathname.split("/"),
      root = roots[kind],
      file = resolve(root ?? "", ...parts);
    if (!root || !file.startsWith(root + sep)) throw Error();
    requests++;
    const bytes = await readFile(file);
    res.setHeader(
      "Content-Type",
      {
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".wasm": "application/wasm",
        ".jpg": "image/jpeg",
      }[extname(file)] ?? "application/octet-stream",
    );
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.HEALTH_CODEC_BROWSER_CHANNEL ?? "msedge",
    headless: true,
    args: [
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  const page = await browser.newPage();
  await page.goto(base);
  const proof = await page.evaluate(async (base) => {
    const check = (v, label) => {
      if (!v) throw new Error(label);
    };
    const api = await import(base + "/dist/local/mediapipe.js"),
      { createHealthApi } = await import(base + "/dist/api/index.js");
    const source = {
      targetUserId: "owner",
      connectionId: "browser",
      deviceId: "inference",
      transport: "browser",
    };
    const runtime = (task) => ({
      moduleUrl: base + "/assets/runtime/vision_bundle.mjs",
      wasmRoot: base + "/assets/runtime/wasm",
      modelAssetPath: base + "/assets/" + task + ".task",
    });
    const bitmaps = {};
    for (const name of ["pose.jpg", "portrait.jpg", "right_hands.jpg"])
      bitmaps[name] = await createImageBitmap(
        await (await fetch(base + "/assets/" + name)).blob(),
      );
    const cases = [];
    for (const task of ["pose", "hand", "face", "holistic", "gesture"]) {
      const image =
        bitmaps[
          task === "face"
            ? "portrait.jpg"
            : task === "hand" || task === "gesture"
              ? "right_hands.jpg"
              : "pose.jpg"
        ];
      const options =
        task === "pose"
          ? { outputSegmentationMasks: true }
          : task === "face"
            ? {
                outputFaceBlendshapes: true,
                outputFacialTransformationMatrixes: true,
              }
            : task === "holistic"
              ? {
                  outputPoseSegmentationMasks: true,
                  outputFaceBlendshapes: true,
                }
              : { numHands: 2 };
      const c = api.createMediaPipe({
        task,
        source,
        runtime: runtime(task),
        options,
        timeoutMs: 45000,
      });
      try {
        await c.ready;
        const input = await createImageBitmap(image);
        const a = await c.infer({ image: input, timestampMs: 10 });
        check(input.width === 0, "input bitmap not transferred");
        const landmarks =
          a.result.poseLandmarks ??
          a.result.landmarks ??
          a.result.faceLandmarks;
        check(landmarks.length > 0, task + " positive detections missing");
        const masks =
          a.result.segmentationMasks ?? a.result.poseSegmentationMasks;
        const sample = masks?.[0]?.data.slice(0, 16);
        const b = await c.infer({
          image: await createImageBitmap(image),
          timestampMs: 20,
        });
        check(b.sequence === 1, task + " sequence");
        if (sample)
          check(
            sample.every((v, i) => Object.is(v, masks[0].data[i])),
            "borrowed mask mutated after next inference",
          );
        const repeat = await createImageBitmap(image);
        try {
          await c.infer({ image: repeat, timestampMs: 20 });
          throw new Error("repeated video timestamp accepted");
        } catch (e) {
          check(e.code === "input", "wrong repeat failure");
          check(repeat.width > 0, "rejected bitmap consumed");
          repeat.close();
        }
        if (task === "face") {
          check(
            a.result.faceBlendshapes[0].categories.length > 0,
            "missing face blendshapes",
          );
          check(
            a.result.facialTransformationMatrixes[0].data.length === 16,
            "native face matrix",
          );
        }
        cases.push({
          task,
          runningMode: "VIDEO",
          positiveGroups: landmarks.length,
          landmarksPerFirstGroup: landmarks[0].length,
          maskPixels: masks?.[0]?.data.length ?? 0,
          sequenceAndClock: "passed",
          retainedMask: "passed",
          close: await c.close(),
        });
        check(cases.at(-1).close.forced === false, "unclean task close");
      } finally {
        await c.close();
      }
    }
    // IMAGE plus typed RGBA and VideoFrame carriers use the same explicit native workflow.
    const imageTask = api.createMediaPipe({
      task: "pose",
      source,
      runtime: runtime("pose"),
      runningMode: "IMAGE",
      timeoutMs: 45000,
    });
    try {
      await imageTask.ready;
      const image = bitmaps["pose.jpg"],
        canvas = new OffscreenCanvas(image.width, image.height);
      canvas.getContext("2d").drawImage(image, 0, 0);
      const data = canvas
        .getContext("2d")
        .getImageData(0, 0, image.width, image.height).data;
      const a = await imageTask.infer({
        image: { width: image.width, height: image.height, data },
        timestampMs: 5,
      });
      check(data.byteLength === 0, "RGBA bytes not transferred");
      check(a.result.landmarks.length > 0, "RGBA pose");
      const vf = new VideoFrame(image, { timestamp: 5000 });
      await imageTask.infer({ image: vf, timestampMs: 5 });
      check(vf.displayWidth === 0, "VideoFrame not transferred");
      cases.push({
        task: "pose",
        runningMode: "IMAGE",
        rgbaAndVideoFrame: "passed",
        repeatedSourceTimestamp: "passed",
        close: await imageTask.close(),
      });
    } finally {
      await imageTask.close();
    }
    // Model work is demand-only,profile reads do not consume input,and raw mask buffers are shared.
    let pulls = 0,
      stops = 0;
    const body = createHealthApi({
      body: api.mediaPipeDevice({
        task: "pose",
        source,
        runtime: runtime("pose"),
        options: { outputSegmentationMasks: true },
        frames: async () => ({
          next: async () => ({
            image: await createImageBitmap(bitmaps["pose.jpg"]),
            timestampMs: ++pulls * 10,
          }),
          close() {
            stops++;
          },
        }),
        timeoutMs: 45000,
      }),
    }).device("body");
    await body.start({});
    try {
      check(pulls === 0, "prefetch");
      await body.getProfile();
      check(pulls === 0, "destructive profile");
      const a = await body.getActivity();
      check(
        a.status === "ok" && a.data.activity === a.raw,
        "activity raw identity",
      );
      const m = await body.getImaging();
      check(
        m.data.imaging.masks[0].data === m.raw.result.segmentationMasks[0].data,
        "common mask copied",
      );
    } finally {
      await body.disconnect();
    }
    check(stops === 1, "frame source not stopped");
    cases.push({
      task: "common-handles",
      demandProfileActivityMasks: "passed",
      frameSourceCleanup: "passed",
    });
    // Synthetic browser camera exercises owned track/callback cleanup,not physical-device acceptance.
    const devices = navigator.mediaDevices,
      descriptor = Object.getOwnPropertyDescriptor(devices, "getUserMedia"),
      original = devices.getUserMedia.bind(devices);
    let calls = 0,
      cameraStream,
      audio;
    Object.defineProperty(devices, "getUserMedia", {
      configurable: true,
      value: async (constraints) => {
        calls++;
        audio = constraints.audio;
        cameraStream = await original(constraints);
        return cameraStream;
      },
    });
    try {
      const camera = createHealthApi({
        camera: api.mediaPipeDevice({
          task: "face",
          source,
          runtime: runtime("face"),
          frames: api.mediaPipeCamera({
            width: { ideal: 320 },
            height: { ideal: 240 },
            frameRate: { max: 10 },
          }),
          timeoutMs: 45000,
        }),
      }).device("camera");
      check(calls === 0, "camera permission during registration");
      await camera.start({});
      try {
        check(calls === 1 && audio === false, "camera acquisition scope");
        check(
          (await camera.getActivity()).status === "ok",
          "synthetic camera frame",
        );
      } finally {
        await camera.disconnect();
      }
      check(
        cameraStream.getTracks().every((t) => t.readyState === "ended"),
        "owned camera tracks leaked",
      );
      cases.push({
        task: "synthetic-camera",
        lazyPermission: "passed",
        ownedTrackCleanup: "passed",
      });
    } finally {
      if (descriptor)
        Object.defineProperty(devices, "getUserMedia", descriptor);
      else delete devices.getUserMedia;
    }
    // Explicit GPU delegate acceptance is software WebGL here,not a hardware performance claim.
    const gpu = api.createMediaPipe({
      task: "pose",
      source,
      runtime: { ...runtime("pose"), delegate: "GPU" },
      timeoutMs: 45000,
    });
    try {
      await gpu.ready;
      check(
        (
          await gpu.infer({
            image: await createImageBitmap(bitmaps["pose.jpg"]),
            timestampMs: 1,
          })
        ).result.landmarks.length > 0,
        "GPU positive pose",
      );
      cases.push({
        task: "pose",
        delegate: "GPU",
        implementation: "headless SwiftShader software WebGL",
        positiveInference: "passed",
        close: await gpu.close(),
      });
    } finally {
      await gpu.close();
    }
    for (const image of Object.values(bitmaps)) image.close();
    return {
      cases,
      realModelsExecuted: true,
      physicalCameraUsed: false,
      modelsBundledInApi: false,
      browserUserAgent: navigator.userAgent,
    };
  }, base);
  assert.equal(proof.cases.length, 9);
  assert.ok(requests > 0);
  console.log(JSON.stringify(proof));
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
