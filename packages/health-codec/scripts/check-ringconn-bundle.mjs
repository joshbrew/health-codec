import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url));
const r = await build({
  absWorkingDir: root,
  stdin: {
    contents: "export{ringConnDevice}from'health-codec/local/ringconn';",
    resolveDir: root,
  },
  platform: "browser",
  format: "esm",
  target: "es2022",
  bundle: true,
  write: false,
  metafile: true,
});
const modules = Object.values(r.metafile.outputs).flatMap((o) =>
    Object.entries(o.inputs)
      .filter(([, v]) => v.bytesInOutput > 0)
      .map(([p]) => p.replaceAll("\\", "/")),
  ),
  allowed = [
    "dist/api/health-store-profile.js",
    "dist/local/ringconn.js",
    "dist/local/health/index.js",
    "dist/api/index.js",
  ];
for (const p of modules) assert.ok(p === "<stdin>" || allowed.includes(p), p);
const proof = {
  bytes: r.outputFiles[0].contents.length,
  modules: modules.filter((p) => p !== "<stdin>"),
  otherDeviceProfiles: false,
  nativeBackends: false,
  capacitorRuntime: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
