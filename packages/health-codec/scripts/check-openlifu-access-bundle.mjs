import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url)),
  r = await build({
    absWorkingDir: root,
    stdin: {
      contents:
        "export {connectOpenLifu,openLifuDevice} from 'health-codec/local/openlifu';",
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
  used.every((p) =>
    [
      "dist/local/openlifu.js",
      "dist/local/byte-session.js",
      "dist/local/ports.js",
    ].includes(p),
  ),
  JSON.stringify(used),
);
assert.ok(
  !/node:|node_modules|navigator\.|import\(/.test(r.outputFiles[0].text),
);
assert.ok(r.outputFiles[0].contents.length < 131072);
const report = {
  bytes: r.outputFiles[0].contents.length,
  contributingModules: used.length,
  modules: used,
  otherDeviceProfiles: false,
  optionalBackends: 0,
  automaticPortSelection: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
