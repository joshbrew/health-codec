/** Opt-in app asset generation only. No Gradle download,APK install or device execution. */
import { createRequire } from "node:module";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, join } from "node:path";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname } from "node:path";
const root = fileURLToPath(new URL("../../../", import.meta.url)),
  require = createRequire(
    new URL("../../health-codec/package.json", import.meta.url),
  ),
  { build } = require("esbuild");
const out = resolve(root, ".temp/android-haptics-webview-demo/assets");
execFileSync(
  process.execPath,
  [
    join(dirname(require.resolve("typescript/package.json")), "bin", "tsc"),
    "-p",
    resolve(
      root,
      "packages/health-codec-android-haptics/example/web/tsconfig.json",
    ),
  ],
  { encoding: "utf8", windowsHide: true },
);
await mkdir(out, { recursive: true });
const r = await build({
  absWorkingDir: root,
  entryPoints: [
    "packages/health-codec-android-haptics/example/web/demo.ts",
    "packages/health-codec-android-haptics/example/web/actuator.ts",
  ],
  outdir: out,
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  metafile: true,
  logLevel: "warning",
  alias: {
    "health-codec/api": resolve(
      root,
      "packages/health-codec/dist/api/index.js",
    ),
    "health-codec/local/android-view-feedback": resolve(
      root,
      "packages/health-codec/dist/local/android-view-feedback.js",
    ),
    ...Object.fromEntries(
      [
        "android-actuator-transport",
        "android-vibrator",
        "android-vibrator-manager",
      ].map((n) => [
        "health-codec/local/" + n,
        resolve(root, "packages/health-codec/dist/local/" + n + ".js"),
      ]),
    ),
  },
});
await writeFile(
  join(out, "index.html"),
  await readFile(
    resolve(
      root,
      "packages/health-codec-android-haptics/example/web/index.html",
    ),
  ),
);
await writeFile(
  join(out, "actuator.html"),
  await readFile(
    resolve(
      root,
      "packages/health-codec-android-haptics/example/web/actuator.html",
    ),
  ),
);
const inputs = Object.keys(r.metafile.inputs);
assert.ok(
  !inputs.some((p) =>
    /node_modules|apple-haptics|capacitor|local\/serial|cloud\//.test(p),
  ),
);
const proof = {
  appAssetsPrepared: true,
  androidRuntimeExecuted: false,
  gradleLibraryBuild: false,
  physicalAndroid: false,
  externalBackend: false,
  assetBytes: (await readFile(join(out, "demo.js"))).length,
  actuatorAssetBytes: (await readFile(join(out, "actuator.js"))).length,
  assets: ["index.html", "demo.js", "actuator.html", "actuator.js"],
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
