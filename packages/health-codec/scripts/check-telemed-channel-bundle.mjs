import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url)),
  r = await build({
    absWorkingDir: root,
    stdin: {
      contents:
        "export {openTelemedChannel,telemedChannelDevice} from 'health-codec/files/telemed';",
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
assert.ok(
  modules.every((p) =>
    ["dist/files/telemed.js", "dist/files/binary.js"].includes(p),
  ),
);
assert.ok(
  !/node:|navigator\.|import\(|LoadLibrary|CoCreateInstance/.test(
    r.outputFiles[0].text,
  ),
);
const proof = {
  bytes: r.outputFiles[0].contents.length,
  modules,
  otherProfiles: false,
  vendorSdk: false,
  nodeBackend: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
