import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url)),
  r = await build({
    absWorkingDir: root,
    stdin: {
      contents:
        "export {decodeCephasonicsChcap12} from 'health-codec/local/cephasonics';",
      resolveDir: root,
    },
    platform: "browser",
    format: "esm",
    bundle: true,
    target: "es2022",
    write: false,
    metafile: true,
  });
const modules = Object.values(r.metafile.outputs).flatMap((o) =>
  Object.entries(o.inputs)
    .filter(([, v]) => v.bytesInOutput > 0)
    .map(([p]) => p.replaceAll("\\", "/")),
);
assert.deepEqual(modules, ["dist/local/cephasonics.js"]);
assert.ok(
  !/node:|navigator\.|import\(|cusdk\/|cudaMalloc/.test(r.outputFiles[0].text),
);
const proof = {
  bytes: r.outputFiles[0].contents.length,
  modules,
  otherDeviceProfiles: false,
  nativeSdk: false,
  cudaBackend: false,
  upstreamRuntimeCode: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
