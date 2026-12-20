/** Actual desktop Window/iframe/port handoff. Does not execute Android WebView. */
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
    [
      "android-actuator-port-fixture",
      "android-envelope-fixture",
      "android-manager-fixture",
      "android-vibrator-fixture",
    ].map((n) => [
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
    res.end("<!doctype html><title>Android actuator bootstrap fixture</title>");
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
    const T = await import("/core/local/android-actuator-transport.js"),
      D = await import("/core/local/android-vibrator.js"),
      M = await import("/core/local/android-vibrator-manager.js"),
      { actuatorPortFixture } =
        await import("/android-actuator-port-fixture.mjs"),
      check = (v, s) => {
        if (!v) throw Error(s);
      };
    for (const manager of [false, true]) {
      const f = actuatorPortFixture(MessageChannel, { manager }),
        hosts = [];
      let accept;
      const first = new Promise((r) => (accept = r)),
        binding = T.installAndroidActuatorBootstrap(window, {
          protocol: f.protocol,
          onHost(h) {
            hosts.push(h);
            accept(h);
          },
        });
      const iframe = document.createElement("iframe");
      iframe.sandbox = "allow-scripts";
      const blocked = new Promise((resolve) => {
        const listener = (e) => {
          if (
            e.source === iframe.contentWindow &&
            e.data?.probe === "blocked"
          ) {
            window.removeEventListener("message", listener);
            resolve(true);
          }
        };
        window.addEventListener("message", listener);
      });
      iframe.srcdoc =
        '<script>try{parent.__healthCodecAndroidActuatorBootstrap("forged-token-000000000001")}catch(e){parent.postMessage({probe:"blocked"},"*")}<\/script>';
      document.body.append(iframe);
      await blocked;
      check(hosts.length === 0, "Subframe armed parent");
      const offer = (peer) => {
        check(
          window.__healthCodecAndroidActuatorBootstrap(peer.token) === true,
          "Native top-frame arm",
        );
        window.postMessage(
          JSON.stringify({
            channel: peer.channel,
            token: peer.token,
            type: "port",
          }),
          location.origin,
          [peer.port],
        );
      };
      const connect = (host) =>
        manager
          ? M.connectAndroidVibratorManager({
              bridge: M.createAndroidVibratorManagerBridge(host),
            })
          : D.connectAndroidVibrator({
              bridge: D.createAndroidVibratorBridge(host),
            });
      offer(f);
      const h = await first,
        c = await connect(h),
        effect = { kind: "waveform", timingsMs: Array(4096).fill(1) };
      await c.play(
        manager ? { combination: { kind: "all", effect } } : { effect },
      );
      const closed = new Promise((r) =>
        h.signal.addEventListener("abort", r, { once: true }),
      );
      f.closeNative();
      await closed;
      check(c.closed, "Native closure left client open");
      const z = actuatorPortFixture(MessageChannel, { manager }),
        next = new Promise((r) => (accept = r));
      offer(z);
      const fresh = await next,
        d = await connect(fresh);
      check(
        z.requests.length === 1 && z.requests[0].method === "open",
        "Output replay",
      );
      await d.close();
      binding.close();
      check(
        !Object.hasOwn(window, "__healthCodecAndroidActuatorBootstrap"),
        "Arm slot leak",
      );
      f.close();
      z.close();
      iframe.remove();
    }
    return {
      fixtureOnly: true,
      desktopWindowBootstrap: true,
      realTransferredMessagePort: true,
      bothActuatorProtocols: true,
      crossOriginIframeCannotArm: true,
      largeWaveform: true,
      explicitFreshNativeOffer: true,
      noPlaybackReplay: true,
      nativeClosureAbortsOwner: true,
      nativeAndroidRuntime: false,
      physicalAndroid: false,
      optionalBackendInstalled: false,
    };
  });
  assert.equal(proof.bothActuatorProtocols, true);
  const evidence = { ...proof, browserVersion: await browser.version() };
  if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify(evidence, null, 2) + "\n");
  console.log(JSON.stringify(evidence));
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
