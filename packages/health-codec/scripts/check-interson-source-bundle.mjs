import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url));
async function selected(names) {
  const r = await build({
    absWorkingDir: root,
    stdin: {
      contents: `export{${names}}from'health-codec/local/interson';`,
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
    !/node:|navigator\.|import\(|LoadLibrary|Interson\.dll/.test(
      r.outputFiles[0].text,
    ),
  );
  return { bytes: r.outputFiles[0].contents.length, modules };
}
const source = await selected("intersonRfDevice,openIntersonRfSource"),
  decoder = await selected("decodeIntersonRf");
const proof = {
  ...source,
  decoderOnlyBytes: decoder.bytes,
  otherProfiles: false,
  optionalBackends: false,
  vendorSdk: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
