/** Development-only real Window proof;injected actuator,no physical output,SDK or browser download. */
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
if (!process.env.HEALTH_CODEC_PLAYWRIGHT_PATH)
  throw Error("Provide host Playwright");
const { chromium } = await import(
    pathToFileURL(resolve(process.env.HEALTH_CODEC_PLAYWRIGHT_PATH))
  ),
  dist = fileURLToPath(new URL("../dist/", import.meta.url)),
  tests = fileURLToPath(new URL("../tests/", import.meta.url));
const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, "http://127.0.0.1");
    if (u.pathname === "/") {
      res.setHeader("content-type", "text/html");
      res.end("<!doctype html><title>Web Vibration Window proof</title>");
      return;
    }
    let file;
    if (u.pathname.startsWith("/core/")) {
      file = resolve(dist, decodeURIComponent(u.pathname.slice(6)));
      const p = relative(dist, file);
      if (p === ".." || p.startsWith(".." + sep) || p.includes(":"))
        throw Error("scope");
    } else if (
      ["/web-vibration-fixture.mjs", "/web-vibration-proof.mjs"].includes(
        u.pathname,
      )
    )
      file = resolve(tests, u.pathname.slice(1));
    else throw Error("route");
    res.setHeader("content-type", "text/javascript");
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.HEALTH_CODEC_BROWSER_CHANNEL ?? "msedge",
    headless: true,
  });
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:" + server.address().port);
  await page.setContent(
    '<button id="activate">Activate the local test page</button>',
  );
  await page.click("#activate");
  const proof = await page.evaluate(async () => {
    const { proveWebVibration } = await import("/web-vibration-proof.mjs"),
      m = await import("/core/local/web-vibration.js");
    let native;
    if (typeof navigator.vibrate === "function") {
      const c = m.connectWebVibration({
        targetUserId: "test",
        connectionId: "native-zero-only",
      });
      const receipt = await c.stop();
      if (typeof receipt.raw !== "boolean") throw Error("native boolean");
      native = {
        apiPresent: true,
        zeroCancellationReceipt: receipt.raw,
        positivePatternRequested: false,
      };
      await c.close();
    } else {
      const d = m.webVibrationDevice({
          targetUserId: "test",
          connectionId: "native-unavailable",
        }),
        setup = await d.setup({}, { signal: new AbortController().signal });
      if (setup.status !== "action-required")
        throw Error("native absence guidance");
      native = { apiPresent: false, positivePatternRequested: false };
    }
    return {
      ...(await proveWebVibration(
        () => import("/core/local/web-vibration.js"),
        () => import("/core/api/index.js"),
        () => import("/web-vibration-fixture.mjs"),
      )),
      actualWindow: true,
      injectedPositivePatterns: true,
      nativeZeroOnly: native,
      workerAcquisition: false,
    };
  });
  assert.equal(proof.ownedCleanup, true);
  assert.equal(proof.nativeZeroOnly.positivePatternRequested, false);
  const result = { ...proof, browser: await browser.version() };
  if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify(result));
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
