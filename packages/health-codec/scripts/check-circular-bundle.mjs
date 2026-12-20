import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url)),
  proof = {};
for (const [id, factory] of [
  ["circular", "circularDevice"],
  ["ringconn", "ringConnDevice"],
]) {
  const r = await build({
    absWorkingDir: root,
    stdin: {
      contents: `export{${factory}}from'health-codec/local/${id}';`,
      resolveDir: root,
    },
    platform: "browser",
    format: "esm",
    target: "es2022",
    bundle: true,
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
  for (const p of modules)
    assert.ok(
      [
        `dist/local/${id}.js`,
        "dist/local/health/index.js",
        "dist/api/index.js",
        "dist/api/health-store-profile.js",
      ].includes(p),
      p,
    );
  proof[id] = {
    bytes: r.outputFiles[0].contents.length,
    modules,
    otherDeviceProfiles: false,
    nativeBackends: false,
    capacitorRuntime: false,
  };
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
