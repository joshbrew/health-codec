import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const root = fileURLToPath(new URL("../", import.meta.url)),
  r = await build({
    absWorkingDir: root,
    stdin: {
      contents:
        "export{connectGameControllerHaptics,discoverGameControllers,gameControllerHapticsDevice,createWebKitGameControllerHapticsBridge}from'health-codec/local/apple-gamecontroller';",
      resolveDir: root,
    },
    bundle: true,
    platform: "browser",
    format: "esm",
    target: "es2022",
    write: false,
    metafile: true,
  });
const modules = Object.values(r.metafile.outputs)
  .flatMap((o) =>
    Object.entries(o.inputs)
      .filter(([, v]) => v.bytesInOutput > 0)
      .map(([p]) => p.replaceAll("\\", "/")),
  )
  .filter((p) => p !== "<stdin>");
assert.deepEqual(
  modules.slice().sort(),
  [
    "dist/api/index.js",
    "dist/files/ahap-json.js",
    "dist/files/ahap.js",
    "dist/local/apple-haptics.js",
    "dist/local/apple-gamecontroller.js",
    "dist/local/haptics-owner.js",
  ].sort(),
);
const proof = {
  bytes: r.outputFiles[0].contents.length,
  modules,
  appleSDK: false,
  nativePackage: false,
  otherHapticDrivers: false,
  otherIntegrations: false,
  node: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
