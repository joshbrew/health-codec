import { build } from "esbuild";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const r = await build({
  absWorkingDir: root,
  stdin: {
    contents:
      "export {parseSysmexCs2500Message,sysmexCs2500Results} from 'health-codec/clinical/sysmex-cs2500';",
    resolveDir: root,
    sourcefile: "cs2500-only.mjs",
  },
  bundle: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  write: false,
  metafile: true,
  treeShaking: true,
});
const used = Object.values(r.metafile.outputs).flatMap((o) =>
    Object.entries(o.inputs)
      .filter(([, v]) => v.bytesInOutput > 0)
      .map(([p]) => p.replaceAll("\\", "/")),
  ),
  code = r.outputFiles[0].text;
assert.ok(
  !used.some((p) => /node_modules|health-codec-node|cloud\/|workers\//.test(p)),
);
assert.ok(
  !/function connectAstm|function openAstm|function connectCobas|function connectAtellica/.test(
    code,
  ),
);
const report = {
  bytes: r.outputFiles[0].contents.length,
  contributingModules: used.length,
  unusedTransportsRemoved: true,
  otherDeviceProfiles: false,
  optionalBackends: 0,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
