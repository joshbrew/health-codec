import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url)),
  r = await build({
    absWorkingDir: root,
    stdin: {
      contents:
        "export {decodeOpenLifuPacket,createOpenLifuDecoder,decodeOpenLifuObservation} from 'health-codec/local/openlifu';",
      resolveDir: root,
    },
    bundle: true,
    platform: "browser",
    format: "esm",
    target: "es2022",
    write: false,
    metafile: true,
  });
const used = Object.values(r.metafile.outputs).flatMap((o) =>
  Object.entries(o.inputs)
    .filter(([, v]) => v.bytesInOutput > 0)
    .map(([p]) => p.replaceAll("\\", "/")),
);
assert.ok(
  used.every((p) => p === "dist/local/openlifu.js"),
  JSON.stringify(used),
);
assert.ok(!/node:|navigator\.|\.write\(|import\(/.test(r.outputFiles[0].text));
const report = {
  bytes: r.outputFiles[0].contents.length,
  contributingModules: used.length,
  otherDeviceProfiles: false,
  deviceIo: false,
  optionalBackends: 0,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
