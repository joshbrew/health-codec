import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url)),
  r = await build({
    absWorkingDir: root,
    stdin: {
      contents: "export{decodeIntersonRf}from'health-codec/local/interson';",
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
);
assert.deepEqual(modules, ["dist/local/interson.js"]);
assert.ok(
  !/node:|navigator\.|import\(|LoadLibrary|Interson\.dll|OpenIGTLink/.test(
    r.outputFiles[0].text,
  ),
);
const proof = {
  bytes: r.outputFiles[0].contents.length,
  modules,
  otherProfiles: false,
  optionalBackends: false,
  vendorSdk: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
