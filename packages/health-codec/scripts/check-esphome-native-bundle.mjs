import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url)),
  r = await build({
    absWorkingDir: root,
    stdin: {
      contents: "export * from 'health-codec/local/esphome/native';",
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
assert.deepEqual(modules, ["dist/local/esphome/native.js"]);
const proof = {
  bytes: r.outputFiles[0].contents.length,
  modules,
  tcp: false,
  crypto: false,
  webGet: false,
  sse: false,
  protobufRuntime: false,
  otherIntegrations: false,
  nativeBackend: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
