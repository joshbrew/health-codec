import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const r = await build({
  absWorkingDir: fileURLToPath(new URL("../", import.meta.url)),
  stdin: {
    contents:
      "export {parseSysmexCnMessage,sysmexCnResults,sysmexCnComments} from 'health-codec/clinical/sysmex-cn';",
    resolveDir: fileURLToPath(new URL("../", import.meta.url)),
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
);
assert.ok(
  used.every(
    (p) =>
      p.includes("/clinical/astm.js") || p.includes("/clinical/sysmex-cn.js"),
  ),
);
assert.ok(
  !/function connectAstm|node:|health-codec-node|CS-2500/.test(
    r.outputFiles[0].text,
  ),
);
assert.ok(
  !/function connectSysmexCn|HIT IgGs U\/mL|~Abs PRP_e/.test(
    r.outputFiles[0].text,
  ),
);
const feed = await build({
  absWorkingDir: fileURLToPath(new URL("../", import.meta.url)),
  stdin: {
    contents:
      "export {sysmexCnDevice,sysmexCnResultViews} from 'health-codec/clinical/sysmex-cn';",
    resolveDir: fileURLToPath(new URL("../", import.meta.url)),
  },
  bundle: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  write: false,
  metafile: true,
  treeShaking: true,
});
const feedInputs = Object.values(feed.metafile.outputs).flatMap((o) =>
  Object.entries(o.inputs)
    .filter(([, v]) => v.bytesInOutput > 0)
    .map(([p]) => p.replaceAll("\\", "/")),
);
assert.ok(
  feedInputs.every((p) =>
    /(?:^|\/)dist\/(clinical\/(astm|sysmex-cn)|api\/(index|local|types)|core\/index|local\/ports)\.js$/.test(
      p,
    ),
  ),
  JSON.stringify(feedInputs),
);
assert.ok(
  !/node:|health-codec-node|CS-2500|function connectCobas|function connectAtellica/.test(
    feed.outputFiles[0].text,
  ),
);
const report = {
  bytes: r.outputFiles[0].contents.length,
  contributingModules: used.length,
  otherDeviceProfiles: false,
  optionalBackends: 0,
  unusedTransportsRemoved: true,
  unusedReferencesRemoved: true,
  selectedCommonFeed: {
    bytes: feed.outputFiles[0].contents.length,
    contributingModules: feedInputs.length,
    otherDeviceProfiles: false,
    optionalBackends: 0,
  },
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
