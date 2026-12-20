import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url)),
  r = await build({
    absWorkingDir: root,
    stdin: {
      contents:
        "export{connectEsphomeEvents,esphomeEventDevice}from'health-codec/local/esphome/events';",
      resolveDir: root,
    },
    platform: "browser",
    format: "esm",
    target: "es2022",
    bundle: true,
    write: false,
    metafile: true,
  }),
  modules = Object.values(r.metafile.outputs)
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
    "dist/api/local.js",
    "dist/local/esphome/error.js",
    "dist/local/esphome/events.js",
  ].sort(),
);
const proof = {
  bytes: r.outputFiles[0].contents.length,
  modules,
  nativeTcpNoise: false,
  webGetClient: false,
  mqtt: false,
  otherIntegrations: false,
  nativeBackend: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
