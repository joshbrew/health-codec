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
      res.end("<!doctype html><title>Gamepad owned Window proof</title>");
      return;
    }
    let file;
    if (u.pathname.startsWith("/core/")) {
      file = resolve(dist, decodeURIComponent(u.pathname.slice(6)));
      const p = relative(dist, file);
      if (p === ".." || p.startsWith(".." + sep) || p.includes(":"))
        throw Error("scope");
    } else if (
      ["/gamepad-fixture.mjs", "/gamepad-proof.mjs"].includes(u.pathname)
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
  const proof = await page.evaluate(async () => {
    const { proveGamepad } = await import("/gamepad-proof.mjs"),
      m = await import("/core/local/gamepad.js");
    const native = m.discoverGamepads();
    if (!Array.isArray(native)) throw Error("native discovery");
    return {
      ...(await proveGamepad(
        () => import("/core/local/gamepad.js"),
        () => import("/core/api/index.js"),
        () => import("/gamepad-fixture.mjs"),
      )),
      actualWindow: true,
      nativeWindowDiscovery: true,
      workerAcquisition: false,
      injectedActuator: true,
    };
  });
  assert.equal(proof.ownedResetAndCleanup, true);
  assert.equal(proof.nativeWindowDiscovery, true);
  const result = { ...proof, browser: await browser.version() };
  if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify(result));
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
