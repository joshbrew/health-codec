import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
const result = await build({
  absWorkingDir: fileURLToPath(new URL("../", import.meta.url)),
  stdin: {
    contents: `import {createHealthApi} from 'health-codec/api';import {heartRateDevice} from 'health-codec/api/local';export const health=createHealthApi({strap:heartRateDevice()});`,
    resolveDir: fileURLToPath(new URL("../", import.meta.url)),
    sourcefile: "one-strap-app.mjs",
  },
  bundle: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  write: false,
  metafile: true,
  treeShaking: true,
});
const used = Object.values(result.metafile.outputs).flatMap((o) =>
  Object.entries(o.inputs)
    .filter(([, v]) => v.bytesInOutput > 0)
    .map(([p]) => p.replaceAll("\\", "/")),
);
for (const path of used)
  assert.ok(
    !/node_modules|local\/(bangle|serial)|cloud\/|workers\/|integrations\/(?!bluetooth-standard\/)/.test(
      path,
    ),
    "Unexpected single-strap code:" + path,
  );
console.log(
  JSON.stringify({
    singleDevice: "heart-rate",
    browserBundleBytes: result.outputFiles[0].contents.length,
    contributingModules: used.length,
    unrelatedDevices: false,
    optionalBackends: 0,
  }),
);
