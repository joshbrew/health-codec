import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const root = fileURLToPath(new URL("../", import.meta.url));
async function bundle(contents, entries, max) {
  const r = await build({
    absWorkingDir: root,
    stdin: { contents, resolveDir: root },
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
  assert.deepEqual(modules.slice().sort(), entries.slice().sort());
  assert.ok(r.outputFiles[0].contents.length < max);
  return {
    bytes: r.outputFiles[0].contents.length,
    modules,
    androidSDK: false,
    nativePackage: false,
    otherIntegrations: false,
    node: false,
    capacitor: false,
    backendInstalled: false,
  };
}
const leaf = [
  "dist/local/android-haptics-error.js",
  "dist/local/haptics-port.js",
  "dist/local/android-actuator-transport.js",
];
const proof = {
  transport: await bundle(
    "export * from 'health-codec/local/android-actuator-transport';",
    leaf,
    50000,
  ),
  selectedClients: await bundle(
    "export * from 'health-codec/local/android-actuator-transport';export * from 'health-codec/local/android-vibrator';export * from 'health-codec/local/android-vibrator-manager';",
    [
      ...leaf,
      "dist/api/index.js",
      "dist/local/haptics-owner.js",
      "dist/local/haptics-cue-session.js",
      "dist/local/android-vibrator.js",
      "dist/local/android-vibrator-manager.js",
    ],
    150000,
  ),
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
