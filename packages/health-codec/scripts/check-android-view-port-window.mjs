/** Actual desktop Window/iframe/MessageChannel proof,not an Android WebView execution claim. */
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, relative } from "node:path";
import assert from "node:assert/strict";
if (!process.env.HEALTH_CODEC_PLAYWRIGHT_PATH)
  throw Error("Host Playwright required");
const { chromium } = await import(
    pathToFileURL(resolve(process.env.HEALTH_CODEC_PLAYWRIGHT_PATH))
  ),
  dist = fileURLToPath(new URL("../dist/", import.meta.url)),
  fixtures = new Map(
    ["android-view-fixture", "android-view-port-fixture"].map((n) => [
      "/" + n + ".mjs",
      new URL("../tests/" + n + ".mjs", import.meta.url),
    ]),
  );
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (fixtures.has(url.pathname)) {
      res.setHeader("content-type", "text/javascript");
      res.end(await readFile(fixtures.get(url.pathname)));
      return;
    }
    if (url.pathname.startsWith("/core/")) {
      const p = resolve(dist, decodeURIComponent(url.pathname.slice(6))),
        r = relative(dist, p);
      if (r.startsWith("..") || !r.endsWith(".js")) throw Error("path");
      res.setHeader("content-type", "text/javascript");
      res.end(await readFile(p));
      return;
    }
    res.setHeader("content-type", "text/html");
    res.end("<!doctype html><title>Android bootstrap fixture</title>");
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
    const m = await import("/core/local/android-view-feedback.js"),
      { androidViewFixture } = await import("/android-view-fixture.mjs"),
      { viewPortFixture } = await import("/android-view-port-fixture.mjs"),
      check = (v, s) => {
        if (!v) throw Error(s);
      },
      hosts = [];
    let accepted;
    const first = new Promise((r) => (accepted = r)),
      binding = m.installAndroidViewFeedbackBootstrap(window, {
        onHost(h) {
          hosts.push(h);
          accepted(h);
        },
      });
    const iframe = document.createElement("iframe");
    iframe.sandbox = "allow-scripts";
    const blocked = new Promise((resolve) => {
      const listener = (e) => {
        if (e.source === iframe.contentWindow && e.data?.probe === "blocked") {
          window.removeEventListener("message", listener);
          resolve(true);
        }
      };
      window.addEventListener("message", listener);
    });
    iframe.srcdoc =
      '<script>try{parent.__healthCodecAndroidViewBootstrap(\'forged-token-000000000001\')}catch(e){parent.postMessage({probe:\'blocked\'},\'*\')}parent.postMessage(\'{"channel":"health-codec.android-view-feedback","token":"forged-token-000000000001","type":"port"}\',\'*\')<\/script>';
    document.body.append(iframe);
    await blocked;
    check(hosts.length === 0, "iframe armed parent");
    const f = viewPortFixture(
      MessageChannel,
      m.androidViewFeedbackConstants,
      androidViewFixture,
    );
    check(
      window.__healthCodecAndroidViewBootstrap(f.token) === true,
      "native arm",
    );
    window.postMessage(
      JSON.stringify({
        channel: "health-codec.android-view-feedback",
        token: f.token,
        type: "port",
      }),
      location.origin,
      [f.port],
    );
    const h = await first;
    const c = await m.connectAndroidViewFeedback({
      bridge: m.createAndroidViewFeedbackBridge(h),
    });
    await c.play({ type: "CONFIRM" });
    const closed = new Promise((r) =>
      h.signal.addEventListener("abort", r, { once: true }),
    );
    f.closeNative();
    await closed;
    check(c.closed, "idle owner did not close");
    const z = viewPortFixture(
        MessageChannel,
        m.androidViewFeedbackConstants,
        androidViewFixture,
      ),
      next = new Promise((r) => (accepted = r));
    check(
      window.__healthCodecAndroidViewBootstrap(z.token) === true,
      "fresh arm",
    );
    window.postMessage(
      JSON.stringify({
        channel: "health-codec.android-view-feedback",
        token: z.token,
        type: "port",
      }),
      location.origin,
      [z.port],
    );
    const second = await next;
    const d = await m.connectAndroidViewFeedback({
      bridge: m.createAndroidViewFeedbackBridge(second),
    });
    check(
      z.requests.every((r) => r.method === "open"),
      "replayed output",
    );
    await d.close();
    binding.close();
    f.close();
    z.close();
    iframe.remove();
    check(
      !Object.hasOwn(window, "__healthCodecAndroidViewBootstrap"),
      "global slot leaked",
    );
    return {
      fixtureOnly: true,
      desktopWindowBootstrap: true,
      realTransferredMessagePort: true,
      crossOriginIframeCannotArm: true,
      explicitFreshNativeOffer: true,
      noPlaybackReplay: true,
      nativeClosureAbortsOwner: true,
      nativeAndroidRuntime: false,
      physicalAndroid: false,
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
