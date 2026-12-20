/** Optional development proof using an installed Chromium browser and host Playwright.
 * HEALTH_CODEC_PLAYWRIGHT_PATH points to playwright-core/index.mjs; no automatic install/download.
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url)),
  dist = resolve(root, "dist");
if (!process.env.HEALTH_CODEC_PLAYWRIGHT_PATH)
  throw Error(
    "Set HEALTH_CODEC_PLAYWRIGHT_PATH to a host-installed playwright-core/index.mjs",
  );
const { chromium } = await import(
  pathToFileURL(resolve(process.env.HEALTH_CODEC_PLAYWRIGHT_PATH))
);
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.pathname === "/fixture.json") {
      res.setHeader("content-type", "application/json");
      res.end(
        await readFile(
          resolve(root, "tests/fixtures/pupil-core-media-reference.json"),
        ),
      );
      return;
    }
    if (url.pathname === "/yuv-fixture.json") {
      res.setHeader("content-type", "application/json");
      res.end(
        await readFile(
          resolve(root, "tests/fixtures/pupil-core-yuv-reference.json"),
        ),
      );
      return;
    }
    if (url.pathname.startsWith("/core/")) {
      const file = resolve(dist, decodeURIComponent(url.pathname.slice(6))),
        scope = relative(dist, file);
      if (
        scope.startsWith(".." + sep) ||
        scope === ".." ||
        scope.includes(":")
      ) {
        res.writeHead(403).end();
        return;
      }
      res.setHeader("content-type", "text/javascript");
      res.end(await readFile(file));
      return;
    }
    res.setHeader("content-type", "text/html");
    res.end(
      "<!doctype html><title>health-codec synthetic Pupil image proof</title>",
    );
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r, j) => {
  server.once("error", j);
  server.listen(0, "127.0.0.1", r);
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.HEALTH_CODEC_BROWSER_CHANNEL ?? "msedge",
    headless: true,
  });
  const page = await browser.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:" + server.address().port);
  const evidence = await page.evaluate(async () => {
    const api = await import("/core/local/pupil-core.js"),
      wire = await import("/core/rpc/wire.js"),
      fixture = await (await fetch("/fixture.json")).json();
    const yuvFixture = await (await fetch("/yuv-fixture.json")).json();
    const results = [],
      worker = api.createPupilCoreImageWorker({ timeoutMs: 10000 });
    const frame = (i) => {
      const f = fixture.images[i],
        topic = "frame.world";
      return api.decodePupilCoreMessage(
        api.encodePupilCoreMessage(
          topic,
          {
            topic,
            format: f.format,
            width: f.width,
            height: f.height,
            index: i,
            timestamp: 535741.715303987,
          },
          [Uint8Array.from(f.bytes)],
        ),
        { receivedTimeMs: 123 },
      );
    };
    try {
      for (let i = 0; i < fixture.images.length; i++) {
        const native = frame(i),
          reading = await worker.decode(native),
          expected = fixture.images[i].rgba;
        if (
          reading.raw.data.timestamp !== 535741.715303987 ||
          reading.raw.receivedTimeMs !== 123 ||
          reading.data.format !== "rgba8" ||
          reading.data.pixels.length !== expected.length ||
          native.raw[2].length === 0
        )
          throw Error("Native/pixel contract mismatch");
        const deltas = reading.data.pixels.map((v, j) =>
            Math.abs(v - expected[j]),
          ),
          maximum = Math.max(...deltas);
        if (maximum > (i < 2 ? 0 : 3))
          throw Error("Independent Pillow pixel mismatch " + maximum);
        if (!reading.data.pixels.every((v, j) => j % 4 !== 3 || v === 255))
          throw Error("Invalid alpha");
        const copied = wire.decodeHealthWire(wire.encodeHealthWire(reading));
        if (
          copied.raw.raw[2].length !== fixture.images[i].bytes.length ||
          copied.data.pixels.length !== expected.length
        )
          throw Error("Wire did not preserve original JPEG/raw bytes");
        results.push({
          format: fixture.images[i].format,
          coding: fixture.images[i].coding ?? null,
          maxPixelDelta: maximum,
          conversion: reading.data.conversion,
          sourceTimePreserved: true,
        });
      }
      const native = frame(1);
      await worker.decode(native, { transferInput: true });
      if (native.raw[2].byteLength !== 0)
        throw Error("Explicit transfer did not detach");
    } finally {
      worker.close();
    }
    let yuvVectors = 0,
      yuvMaxDelta = 0;
    for (const subsampling of ["444", "422", "420", "gray", "440", "411"]) {
      const yuvProfile = {
          layout: "turbojpeg-planar",
          subsampling,
          rgba: {
            matrix: "jpeg-bt601",
            range: "full",
            chromaReconstruction: "nearest",
          },
        },
        yuvWorker = api.createPupilCoreImageWorker({
          yuvProfile,
          timeoutMs: 10000,
        });
      try {
        for (const f of yuvFixture.images.filter(
          (f) => f.subsampling === subsampling,
        )) {
          const topic = "frame.eye.0",
            native = api.decodePupilCoreMessage(
              api.encodePupilCoreMessage(
                topic,
                {
                  topic,
                  format: "yuv",
                  width: f.width,
                  height: f.height,
                  index: 42,
                  timestamp: 535741.715303987,
                },
                [Uint8Array.from(f.bytes)],
              ),
              { receivedTimeMs: 123 },
            ),
            transferInput = yuvVectors % 2 === 0,
            reading = await yuvWorker.decode(native, { transferInput });
          if (
            reading.raw.data.format !== "yuv" ||
            reading.data.yuvProfile.subsampling !== subsampling ||
            reading.data.timestamp !== 535741.715303987 ||
            reading.raw.receivedTimeMs !== 123 ||
            reading.raw.attachments[0].some((v, i) => v !== f.bytes[i]) ||
            native.raw[2].byteLength !== (transferInput ? 0 : f.bytes.length)
          )
            throw Error("YUV worker native/provenance/transfer mismatch");
          if (reading.data.pixels.length !== f.rgba.length)
            throw Error("YUV output dimensions");
          reading.data.pixels.forEach((v, i) => {
            const d = Math.abs(v - f.rgba[i]);
            if (d > (i % 4 === 3 ? 0 : 1))
              throw Error("YUV rational reference mismatch");
            yuvMaxDelta = Math.max(yuvMaxDelta, d);
          });
          yuvVectors++;
        }
      } finally {
        yuvWorker.close();
      }
    }
    return {
      browserImageDecoder: typeof ImageDecoder === "function",
      actualModuleWorker: true,
      reusableWorker: true,
      explicitTransfer: true,
      results,
      yuv: {
        sourceProfiles: 6,
        independentVectors: yuvVectors,
        maxPixelDelta: yuvMaxDelta,
        rawAndSourceTimePreserved: true,
        explicitTransfer: true,
      },
      optionalBackendsInstalled: 0,
    };
  });
  assert.deepEqual(errors, []);
  assert.equal(evidence.results.length, 5);
  assert.equal(evidence.browserImageDecoder, true);
  assert.equal(evidence.yuv.independentVectors, 42);
  const result = {
    ...evidence,
    browserVersion: await browser.version(),
    physicalHardware: false,
  };
  if (process.env.HEALTH_CODEC_BROWSER_EVIDENCE)
    await writeFile(
      resolve(process.env.HEALTH_CODEC_BROWSER_EVIDENCE),
      JSON.stringify(result, null, 2) + "\n",
    );
  console.log(JSON.stringify(result));
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
