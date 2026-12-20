import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const root = fileURLToPath(new URL("../", import.meta.url)),
  r = await build({
    absWorkingDir: root,
    stdin: {
      contents:
        "export{connectAndroidViewFeedback,androidViewFeedbackDevice,createAndroidViewFeedbackBridge,createAndroidViewFeedbackPortHost,installAndroidViewFeedbackBootstrap,waitForAndroidViewFeedbackHost}from'health-codec/local/android-view-feedback';",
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
    "dist/local/haptics-owner.js",
    "dist/local/haptics-cue-session.js",
    "dist/local/android-view-feedback.js",
    "dist/local/haptics-port.js",
  ].sort(),
);
const proof = {
  bytes: r.outputFiles[0].contents.length,
  modules,
  coreHaptics: false,
  uikit: false,
  watchkit: false,
  ahap: false,
  capacitor: false,
  otherIntegrations: false,
  androidSDK: false,
  nativePackage: false,
  node: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
