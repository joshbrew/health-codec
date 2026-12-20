/** Actual desktop Window/iframe/bootstrap proof with an injected WebView peer. No WebView2/WinRT execution. */
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { resolve, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
if (!process.env.HEALTH_CODEC_PLAYWRIGHT_PATH)
  throw Error("Host Playwright required");
const { chromium } = await import(
    pathToFileURL(resolve(process.env.HEALTH_CODEC_PLAYWRIGHT_PATH))
  ),
  dist = fileURLToPath(new URL("../dist/", import.meta.url)),
  fixtures = new Map(
    ["windows-frame-fixture", "windows-input-fixture"].map((n) => [
      "/" + n + ".mjs",
      new URL("../tests/" + n + ".mjs", import.meta.url),
    ]),
  );
const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, "http://localhost");
    if (fixtures.has(u.pathname)) {
      res.setHeader("content-type", "text/javascript");
      res.end(await readFile(fixtures.get(u.pathname)));
      return;
    }
    if (u.pathname.startsWith("/core/")) {
      const p = resolve(dist, decodeURIComponent(u.pathname.slice(6))),
        r = relative(dist, p);
      if (r.startsWith("..") || !r.endsWith(".js")) throw Error("path");
      res.setHeader("content-type", "text/javascript");
      res.end(await readFile(p));
      return;
    }
    res.setHeader("content-type", "text/html");
    res.end("<!doctype html><title>Windows frame fixture</title>");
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
    const W = await import("/core/local/windows-input-haptics.js"),
      F = await import("/windows-frame-fixture.mjs"),
      webview = new F.WindowsWebViewFixture(),
      hosts = [];
    const check = (v, s) => {
      if (!v) throw Error(s);
    };
    const binding = W.installWindowsInputHapticsBootstrap(window, {
      webview,
      onHost: (h) => hosts.push(h),
    });
    const frame = document.createElement("iframe");
    frame.sandbox = "allow-scripts";
    const blocked = new Promise((resolve) => {
      const receive = (e) => {
        if (e.source === frame.contentWindow && e.data?.probe === "blocked") {
          window.removeEventListener("message", receive);
          resolve(true);
        }
      };
      window.addEventListener("message", receive);
    });
    frame.srcdoc =
      '<script>try{parent.__healthCodecWindowsInputBootstrap("forged-token-000000000001")}catch(e){parent.postMessage({probe:"blocked"},"*")}<\/script>';
    document.body.append(frame);
    await blocked;
    check(hosts.length === 0, "Subframe armed native parent");
    webview.offer(window);
    const c = await W.connectWindowsInputHaptics({
      bridge: W.createWindowsInputHapticsBridge(hosts[0]),
    });
    await c.play({ kind: "waveform", waveform: 0, waveformFallback: 0 });
    webview.closeNative();
    check(c.closed, "Idle owner survived native closure");
    webview.source = new F.WindowsWebViewFixture().source;
    webview.requests = [];
    webview.offer(window, "windows-token-000000000002");
    const d = await W.connectWindowsInputHaptics({
      bridge: W.createWindowsInputHapticsBridge(hosts[1]),
    });
    check(webview.requests.length === 1, "Output replayed");
    await d.close();
    binding.close();
    frame.remove();
    check(
      !Object.hasOwn(window, "__healthCodecWindowsInputBootstrap"),
      "Arm leaked",
    );
    return {
      fixtureOnly: true,
      desktopWindowBootstrap: true,
      crossOriginIframeCannotArm: true,
      explicitFreshOffer: true,
      noPlaybackReplay: true,
      nativeClosureAbortsOwner: true,
      webView2RuntimeExecuted: false,
      windowsSdkRuntimeExecuted: false,
      physicalOutput: false,
      optionalBackendInstalled: false,
    };
  });
  assert.equal(proof.crossOriginIframeCannotArm, true);
  const evidence = { ...proof, browserVersion: await browser.version() };
  if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify(evidence, null, 2) + "\n");
  console.log(JSON.stringify(evidence));
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
