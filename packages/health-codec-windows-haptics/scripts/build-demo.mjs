/** Explicit development build. Does not launch the app,install a runtime or download an SDK. */
import { createRequire } from "node:module";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, join, dirname } from "node:path";
import { execFileSync } from "node:child_process";
const root = fileURLToPath(new URL("../../../", import.meta.url)),
  require = createRequire(
    new URL("../../health-codec/package.json", import.meta.url),
  ),
  { build } = require("esbuild"),
  output = resolve(root, ".temp/windows-haptics-demo/assets");
execFileSync(
  process.execPath,
  [
    join(dirname(require.resolve("typescript/package.json")), "bin/tsc"),
    "-p",
    resolve(
      root,
      "packages/health-codec-windows-haptics/example/web/tsconfig.json",
    ),
  ],
  { windowsHide: true, encoding: "utf8" },
);
await mkdir(output, { recursive: true });
const r = await build({
  absWorkingDir: root,
  entryPoints: ["packages/health-codec-windows-haptics/example/web/demo.ts"],
  outfile: join(output, "demo.js"),
  bundle: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  metafile: true,
  logLevel: "warning",
  alias: Object.fromEntries(
    ["api", "local/windows-input-haptics"].map((p) => [
      "health-codec/" + p,
      resolve(
        root,
        "packages/health-codec/dist",
        p === "api" ? "api/index.js" : p + ".js",
      ),
    ]),
  ),
});
await writeFile(
  join(output, "index.html"),
  await readFile(
    resolve(
      root,
      "packages/health-codec-windows-haptics/example/web/index.html",
    ),
  ),
);
let native;
if (process.argv.includes("--native")) {
  if (!process.env.HEALTH_CODEC_WEBVIEW2_DIR)
    throw Error(
      "Set HEALTH_CODEC_WEBVIEW2_DIR to your explicitly installed/extracted development SDK",
    );
  const proof = resolve(root, ".temp/windows-frame-sdk.json");
  execFileSync(
    process.execPath,
    [
      resolve(
        root,
        "packages/health-codec-windows-haptics/scripts/check-sdk.mjs",
      ),
      proof,
    ],
    {
      windowsHide: true,
      encoding: "utf8",
      env: {
        ...process.env,
        HEALTH_CODEC_WINDOWS_DEMO_OUT: resolve(
          root,
          ".temp/windows-haptics-demo/native",
        ),
      },
    },
  );
  native = JSON.parse(await readFile(proof, "utf8")).webview2;
}
const evidence = {
  appAssetsPrepared: true,
  assets: ["index.html", "demo.js"],
  assetBytes: (await readFile(join(output, "demo.js"))).length,
  native: native ?? null,
  appLaunched: false,
  windowsSdkRuntimeExecuted: false,
  physicalOutput: false,
  backendInstalled: false,
};
const path = process.argv.find((p, i) => i > 1 && p !== "--native");
if (path) await writeFile(path, JSON.stringify(evidence, null, 2) + "\n");
console.log(JSON.stringify(evidence));
