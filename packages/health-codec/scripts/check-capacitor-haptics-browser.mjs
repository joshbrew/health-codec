import { build } from "esbuild";
/** Development-only real Window proof;injected actuator,no physical output,SDK or browser download. */
import { createServer } from "node:http";
import { readFile, writeFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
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
const sdk = await build({
  entryPoints: [
    fileURLToPath(
      new URL(
        "../../../.temp/capacitor-haptics-proof/node_modules/@capacitor/haptics/dist/esm/index.js",
        import.meta.url,
      ),
    ),
  ],
  bundle: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  write: false,
});
const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, "http://127.0.0.1");
    if (u.pathname === "/") {
      res.setHeader("content-type", "text/html");
      res.end(
        "<!doctype html><title>Capacitor Haptics SDK Window proof</title>",
      );
      return;
    }
    if (u.pathname === "/sdk.mjs") {
      res.setHeader("content-type", "text/javascript");
      res.end(sdk.outputFiles[0].text);
      return;
    }
    let file;
    if (u.pathname.startsWith("/core/")) {
      file = resolve(dist, decodeURIComponent(u.pathname.slice(6)));
      const p = relative(dist, file);
      if (p === ".." || p.startsWith(".." + sep) || p.includes(":"))
        throw Error("scope");
    } else if (
      [
        "/capacitor-haptics-fixture.mjs",
        "/capacitor-haptics-proof.mjs",
      ].includes(u.pathname)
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
  const typeStage = await mkdtemp(
    join(tmpdir(), "health-codec-capacitor-types-"),
  );
  await writeFile(join(typeStage, "package.json"), '{"type":"module"}');
  const sdkPath = fileURLToPath(
    new URL(
      "../../../.temp/capacitor-haptics-proof/node_modules/@capacitor/haptics/dist/esm/index.js",
      import.meta.url,
    ),
  ).replaceAll("\\", "/");
  const entryPath = fileURLToPath(
    new URL("../dist/local/capacitor-haptics.js", import.meta.url),
  ).replaceAll("\\", "/");
  await writeFile(
    join(typeStage, "consumer.ts"),
    `import{Haptics,ImpactStyle}from ${JSON.stringify(sdkPath)};import{capacitorHapticsDevice}from ${JSON.stringify(entryPath)};const direct=capacitorHapticsDevice({plugin:Haptics,targetUserId:'test',connectionId:'types'});const lazy=capacitorHapticsDevice({loadPlugin:()=>import(${JSON.stringify(sdkPath)}),targetUserId:'test',connectionId:'lazy-types'});const value:Promise<void>=Haptics.impact({style:ImpactStyle.Light});void[direct,lazy,value];`,
  );
  const compiled = spawnSync(
    process.execPath,
    [
      fileURLToPath(
        new URL("../node_modules/typescript/bin/tsc", import.meta.url),
      ),
      "--noEmit",
      "--strict",
      "--skipLibCheck",
      "false",
      "--target",
      "ES2022",
      "--module",
      "NodeNext",
      "--moduleResolution",
      "NodeNext",
      join(typeStage, "consumer.ts"),
    ],
    { encoding: "utf8", windowsHide: true },
  );
  assert.equal(compiled.status, 0, compiled.stdout || compiled.stderr);
  browser = await chromium.launch({
    channel: process.env.HEALTH_CODEC_BROWSER_CHANNEL ?? "msedge",
    headless: true,
  });
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:" + server.address().port);
  const proof = await page.evaluate(async () => {
    const { proveCapacitorHaptics } =
        await import("/capacitor-haptics-proof.mjs"),
      m = await import("/core/local/capacitor-haptics.js");
    const base = await proveCapacitorHaptics(
      () => import("/core/local/capacitor-haptics.js"),
      () => import("/core/api/index.js"),
      () => import("/capacitor-haptics-fixture.mjs"),
    );
    const patterns = [],
      original = Object.getOwnPropertyDescriptor(navigator, "vibrate");
    Object.defineProperty(navigator, "vibrate", {
      configurable: true,
      value: (pattern) => {
        patterns.push(pattern);
        return false;
      },
    });
    try {
      let loads = 0;
      const { createHealthApi } = await import("/core/api/index.js");
      const h = createHealthApi({
        phone: m.capacitorHapticsDevice({
          loadPlugin: async () => {
            loads++;
            return await import("/sdk.mjs");
          },
          platform: "web",
          targetUserId: "test",
          connectionId: "actual-sdk",
        }),
      }).device("phone");
      if (loads !== 0) throw Error("eager SDK");
      await h.start({});
      if (loads !== 1 || patterns.length !== 0)
        throw Error("SDK startup output");
      const receipts = [];
      receipts.push(
        await h.command("play", {
          kind: "impact",
          options: { style: "LIGHT" },
        }),
      );
      receipts.push(
        await h.command("play", {
          kind: "notification",
          options: { type: "WARNING" },
        }),
      );
      receipts.push(
        await h.command("play", { kind: "vibrate", options: { duration: 25 } }),
      );
      await h.command("selectionStart");
      await h.command("selectionChanged");
      await h.command("selectionEnd");
      if (receipts.some((r) => r.status !== "ok" || r.data.raw !== undefined))
        throw Error("native void");
      const before = patterns.length;
      const invalid = await h.command("play", {
        kind: "vibrate",
        options: { duration: 0 },
      });
      if (invalid.status === "ok" || patterns.length !== before)
        throw Error("zero accepted");
      const plugin = h.api.connection().api.plugin;
      await h.disconnect();
      if (h.api.lastCloseResult.outputStop !== "unsupported")
        throw Error("fake physical stop");
      await plugin.vibrate({ duration: 0 });
      if (
        JSON.stringify(patterns) !==
        JSON.stringify([[20], [30, 40, 30, 50, 60], [25], [70], [300]])
      )
        throw Error("actual SDK patterns " + JSON.stringify(patterns));
      return {
        ...base,
        actualWindow: true,
        publishedWebSdk: true,
        sdkVersion: "8.0.2",
        coreVersion: "8.0.0",
        publishedProxyLazy: true,
        allPositivePatternsIntercepted: true,
        nativeVoidRetainedWhenBrowserFalse: true,
        zeroWouldVibrate300: true,
        physicalCapacitor: false,
      };
    } finally {
      if (original) Object.defineProperty(navigator, "vibrate", original);
      else delete navigator.vibrate;
    }
  });
  assert.equal(proof.ownedCleanup, true);
  assert.equal(proof.publishedWebSdk, true);
  assert.equal(proof.allPositivePatternsIntercepted, true);
  const result = {
    ...proof,
    publishedSdkTypes: true,
    browser: await browser.version(),
  };
  if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify(result));
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
