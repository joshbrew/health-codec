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
const roots = {
  dist: distRoot,
  assets: assetsRoot,
  images: resolve(assetsRoot, "../mediapipe-audit"),
};
let requests = 0;
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, "http://local").pathname;
    if (pathname === "/favicon.ico") {
      res.writeHead(204);
      res.end();
      return;
    }
    if (pathname === "/frame.html") {
      res.setHeader("Content-Type", "text/html");
      res.end(
        '<!doctype html><script type="module">import{serveWebGazerFrame}from"/dist/local/webgazer-frame.js";serveWebGazerFrame();</script>',
      );
      return;
    }
    if (pathname === "/stuck.html" || pathname === "/bad.html") {
      res.setHeader("Content-Type", "text/html");
      res.end(`<!doctype html><script>
        parent.postMessage('health-codec:webgazer:available',location.origin);
        addEventListener('message',e=>{if(e.source!==parent||e.data!=='health-codec:webgazer:connect')return;const p=e.ports[0];p.onmessage=e=>{const {id,op}=e.data;if(op==='init')p.postMessage({id,value:null});else if(location.pathname==='/bad.html'&&op==='read')p.postMessage({id:99999,value:null});else if(location.pathname==='/bad.html'&&op==='close')p.postMessage({id,value:{cameraTracksStopped:true,runtimeEndCalled:false}});};p.start();});
      </script>`);
      return;
    }
    if (pathname === "/") {
      res.setHeader("Content-Type", "text/html");
      res.end("<!doctype html><title>WebGazer package acceptance</title>");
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
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  await page.addInitScript(
    ({ base }) => {
      if (window === parent) {
        window.__cameraStreams = [];
        window.__cameraRequests = 0;
        window.__parentClicks = 0;
        return;
      }
      const original = navigator.mediaDevices.getUserMedia.bind(
        navigator.mediaDevices,
      );
      navigator.mediaDevices.getUserMedia = async (constraints) => {
        parent.__cameraRequests++;
        let stream, canvas;
        if (location.search.includes("camera=native"))
          stream = await original(constraints);
        else {
          const image = new Image();
          image.src = base + "/images/portrait.jpg";
          await image.decode();
          canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          canvas.getContext("2d").drawImage(image, 0, 0);
          stream = canvas.captureStream(10);
        }
        parent.__cameraStreams.push(stream);
        window.__cameraProof = { canvas, constraints, stream };
        if (location.search.includes("permission=late"))
          await new Promise((r) => setTimeout(r, 200));
        return stream;
      };
    },
    { base },
  );
  await page.goto(base);
  const proof = await page.evaluate(async (base) => {
    const check = (v, label) => {
      if (!v) throw new Error(label);
    };
    const expect = async (p, code) => {
      try {
        await p;
        throw new Error("expected " + code);
      } catch (e) {
        check(e.code === code, "wrong error " + e.code + " expected " + code);
      }
    };
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const api = await import(base + "/dist/local/webgazer.js"),
      { createHealthApi } = await import(base + "/dist/api/index.js");
    const source = {
      targetUserId: "owner",
      connectionId: "browser",
      deviceId: "gaze",
      transport: "browser",
    };
    const runtime = {
      scriptUrl: base + "/assets/package/dist/webgazer.js",
      solutionPath: base + "/assets/package/dist/mediapipe/face_mesh",
    };
    const options = (extra) => ({
      source,
      runtime,
      timeoutMs: 60000,
      ...extra,
    });
    const cases = [];
    const frames = () => [...document.querySelectorAll("iframe")];
    const last = () => frames().at(-1).contentWindow;
    const clean = async (c) => {
      const r = await c.close();
      check(
        r.frameRemoved && r.cameraTracksStopped === true && !r.forced,
        "unclean owned close",
      );
      return r;
    };
    check(
      frames().length === 0 && window.__cameraRequests === 0,
      "eager import",
    );
    const registration = api.webGazerDevice(options());
    check(
      frames().length === 0 && window.__cameraRequests === 0,
      "eager registration",
    );
    check(registration.specific === undefined, "noncanonical alias");
    const c = api.createWebGazer(options());
    try {
      await c.ready;
      const child = last(),
        sdk = child.webgazer,
        tracker = sdk.getTracker(),
        original = tracker.getEyePatches;
      let inferences = 0;
      tracker.getEyePatches = function (...args) {
        inferences++;
        return original.apply(this, args);
      };
      await sleep(100);
      check(inferences === 0, "idle model inference");
      const first = await c.getCurrentPrediction();
      check(
        first.prediction === null && first.trackerPositions.length === 468,
        "untrained null and native positions",
      );
      check(inferences === 1, "one inference per demand");
      const calibrate = await c.recordScreenPosition({ x: 300, y: 200 });
      check(
        calibrate.calibration.recordRequested &&
          calibrate.calibration.clickRowsAfter === 1,
        "explicit training",
      );
      let log = await c.getCalibrationData();
      check(
        log.length === 1 && log[0].screenPos[0] === 300,
        "native training log",
      );
      document.body.dispatchEvent(
        new MouseEvent("click", { bubbles: true, clientX: 800, clientY: 650 }),
      );
      document.dispatchEvent(
        new MouseEvent("mousemove", {
          bubbles: true,
          clientX: 40,
          clientY: 40,
        }),
      );
      check(
        (await c.getCalibrationData()).length === 1,
        "host interaction leaked into training",
      );
      const p = c.getCurrentPrediction();
      await expect(c.getCurrentPrediction(), "busy");
      const gaze = await p;
      check(
        gaze.prediction !== null && gaze.prediction.all.length === 1,
        "real gaze after native calibration",
      );
      check(
        gaze.viewport.width === 960 && gaze.viewport.height === 720,
        "CSS viewport",
      );
      check(
        gaze.sequence === 2 && gaze.elapsedTimeMs >= first.elapsedTimeMs,
        "sequence/source clock",
      );
      check(
        !("confidence" in gaze.prediction) &&
          !("pupilDiameter" in gaze.prediction),
        "invented clinical/confidence fields",
      );
      const left = gaze.prediction.eyeFeatures.left.patch,
        retained = left.data.slice();
      check(
        left.data.byteOffset === 0 &&
          left.data.byteLength === left.data.buffer.byteLength,
        "owned eye crop",
      );
      await c.getCurrentPrediction();
      check(
        retained.every((v, i) => v === left.data[i]),
        "eye patch changed after next inference",
      );
      const before = inferences;
      c.metadata();
      await c.getCalibrationData();
      await sleep(100);
      check(inferences === before, "background or log/profile inference");
      await expect(
        Promise.resolve().then(() => c.recordScreenPosition({ x: -1, y: 0 })),
        "format",
      );
      await c.resetCalibration();
      check((await c.getCalibrationData()).length === 0, "in-memory reset");
      check(
        (await c.getCurrentPrediction()).prediction === null,
        "training reset",
      );
      check(
        child.__cameraProof.constraints.audio === false,
        "microphone acquisition",
      );
      const databases = await child.indexedDB.databases();
      check(
        !databases.some((d) => d.name === "localforage"),
        "implicit WebGazer storage",
      );
      cases.push({
        name: "real-ridge",
        sdk: "webgazer@3.5.3",
        trackerLandmarks: 468,
        positiveGaze: true,
        untrainedAndResetNull: true,
        rawEyePatchRetention: "passed",
        explicitCalibrationAndNativeLog: "passed",
        noHostMouseOrStorage: "passed",
        boundedDemandAndClock: "passed",
        close: await clean(c),
      });
    } finally {
      await c.close();
    }
    const weighted = api.createWebGazer(
      options({ regression: "weightedRidge", applyKalmanFilter: true }),
    );
    try {
      await weighted.ready;
      await weighted.recordScreenPosition({ x: 200, y: 250 });
      check(
        (await weighted.getCurrentPrediction()).prediction !== null,
        "weighted/Kalman gaze",
      );
      cases.push({
        name: "real-weighted-ridge-native-kalman",
        positiveGaze: true,
        close: await clean(weighted),
      });
    } finally {
      await weighted.close();
    }
    const def = api.webGazerDevice(options()),
      device = createHealthApi({ camera: def }).device("camera");
    await device.start({});
    try {
      const child = last(),
        tracker = child.webgazer.getTracker(),
        fn = tracker.getEyePatches;
      let n = 0;
      tracker.getEyePatches = function (...args) {
        n++;
        return fn.apply(this, args);
      };
      await device.getProfile();
      check(n === 0, "profile inference");
      await device.api.connection().recordScreenPosition({ x: 320, y: 240 });
      const nativePending = device.api.connection().getCurrentPrediction();
      const r = await device.getGaze();
      await nativePending;
      check(
        !device.api.connection().closed,
        "common/native reader coexistence",
      );
      check(
        r.status === "ok" &&
          r.data.gaze === r.raw &&
          r.raw.source.targetUserId === "owner",
        "common raw/ownership",
      );
      const stream = device.stream("gaze"),
        one = await stream.next();
      check(!one.done, "common demand stream");
      await stream.return();
      check(
        !device.api.connection().closed,
        "iterator return closed native session",
      );
    } finally {
      await device.disconnect();
    }
    check(def.api.lastCloseResult.cameraTracksStopped, "common close receipt");
    cases.push({
      name: "common-getters-stream-native-calibration",
      rawIdentity: "passed",
      demandProfile: "passed",
      close: def.api.lastCloseResult,
    });
    const a = api.createWebGazer(
        options({ source: { ...source, deviceId: "a" } }),
      ),
      b = api.createWebGazer(options({ source: { ...source, deviceId: "b" } }));
    try {
      await Promise.all([a.ready, b.ready]);
      await a.recordScreenPosition({ x: 100, y: 100 });
      check(
        (await a.getCalibrationData()).length === 1 &&
          (await b.getCalibrationData()).length === 0,
        "cross-session training",
      );
      await clean(a);
      check(
        (await b.getCurrentPrediction()).prediction === null,
        "sibling teardown",
      );
      cases.push({
        name: "independent-real-model-sessions",
        separateTrainingAndCleanup: "passed",
        close: await clean(b),
      });
    } finally {
      await a.close();
      await b.close();
    }
    const camera = api.createWebGazer(
      options({ frameUrl: base + "/frame.html?camera=native" }),
    );
    try {
      await camera.ready;
      const child = last();
      await camera.getCurrentPrediction();
      check(
        child.__cameraProof.constraints.audio === false,
        "native microphone",
      );
      cases.push({
        name: "browser-permission-synthetic-webcam",
        physicalCameraUsed: false,
        close: await clean(camera),
      });
    } finally {
      await camera.close();
    }
    const lateAbort = new AbortController(),
      before = window.__cameraRequests,
      late = api.createWebGazer(
        options({
          frameUrl: base + "/frame.html?permission=late",
          signal: lateAbort.signal,
        }),
      );
    while (window.__cameraRequests === before) await sleep(5);
    lateAbort.abort();
    await expect(late.ready, "aborted");
    const lateClose = await late.close();
    check(lateClose.frameRemoved, "late permission frame");
    check(
      window.__cameraStreams
        .at(-1)
        .getTracks()
        .every((t) => t.readyState === "ended"),
      "late permission tracks",
    );
    cases.push({
      name: "abort-late-permission",
      ownedTrackCleanup: "passed",
      close: lateClose,
    });
    const capacity = api.createWebGazer(options({ maxResultBytes: 1024 }));
    try {
      await capacity.ready;
      await expect(capacity.getCurrentPrediction(), "capacity");
      const report = await capacity.close();
      check(
        report.frameRemoved && report.cameraTracksStopped,
        "capacity cleanup",
      );
      cases.push({ name: "result-capacity-fails-closed", close: report });
    } finally {
      await capacity.close();
    }
    for (const mode of ["stuck", "bad"]) {
      const fault = api.createWebGazer(
        options({
          frameUrl: base + "/" + mode + ".html",
          timeoutMs: 100,
          closeTimeoutMs: 20,
        }),
      );
      try {
        await fault.ready;
        await expect(
          fault.getCurrentPrediction(),
          mode === "stuck" ? "deadline" : "format",
        );
        const report = await fault.close();
        check(report.frameRemoved, "fault frame leak");
        if (mode === "stuck")
          check(
            report.forced && report.cameraTracksStopped === null,
            "forced close overclaim",
          );
        cases.push({
          name:
            mode === "stuck"
              ? "stalled-host-frame-deadline"
              : "invalid-host-frame-message",
          close: report,
        });
      } finally {
        await fault.close();
      }
    }
    const count = window.__cameraRequests;
    let invalid = 0;
    for (const extra of [
      { frameUrl: "https://other.test/frame.html" },
      {
        runtime: {
          ...runtime,
          scriptUrl: "https://user:pass@other.test/script.js",
        },
      },
    ])
      try {
        api.createWebGazer(options(extra));
      } catch {
        invalid++;
      }
    const rejected = api.webGazerDevice(options());
    await expect(
      rejected.setup(
        { unexpected: true },
        { signal: new AbortController().signal },
      ),
      "input",
    );
    check(
      invalid === 2 &&
        window.__cameraRequests === count &&
        frames().length === 0,
      "untrusted setup side effects",
    );
    check(
      window.__cameraStreams.every((s) =>
        s.getTracks().every((t) => t.readyState === "ended"),
      ),
      "owned track leaked",
    );
    cases.push({
      name: "setup-and-host-boundaries",
      noPermissionOrFrameOnRejection: "passed",
      allOwnedCameraTracksEnded: true,
    });
    return {
      cases,
      realModelsExecuted: true,
      sdkBundledInApi: false,
      physicalCameraUsed: false,
      execution: "owned same-origin DOM frames;not a Worker/CPU-thread claim",
      browserUserAgent: navigator.userAgent,
    };
  }, base);
  assert.equal(proof.cases.length, 10);
  assert.ok(requests > 0);
  assert.deepEqual(pageErrors, []);
  console.log(JSON.stringify(proof));
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
