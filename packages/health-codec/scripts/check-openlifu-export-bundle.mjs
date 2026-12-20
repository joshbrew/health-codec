import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url));
const reports = {};
for (const [name, selected] of [
  ["parser", "parseOpenLifuExport,iterateOpenLifuLog"],
  ["common", "openLifuExportDevice"],
]) {
  const r = await build({
    absWorkingDir: root,
    stdin: {
      contents: `export {${selected}} from 'health-codec/files/openlifu';`,
      resolveDir: root,
    },
    bundle: true,
    platform: "browser",
    format: "esm",
    target: "es2022",
    metafile: true,
    write: false,
  });
  const modules = Object.values(r.metafile.outputs).flatMap((o) =>
    Object.entries(o.inputs)
      .filter(([, v]) => v.bytesInOutput > 0)
      .map(([p]) => p.replaceAll("\\", "/")),
  );
  assert.ok(
    modules.every((p) =>
      ["dist/files/openlifu.js", "dist/files/binary.js"].includes(p),
    ),
    JSON.stringify(modules),
  );
  assert.ok(
    !/node:|navigator\.|openByteSession|encodeOpenLifuQuery|openLifuReadQueries|921600|import\(/.test(
      r.outputFiles[0].text,
    ),
  );
  reports[name] = {
    bytes: r.outputFiles[0].contents.length,
    modules,
    otherDeviceProfiles: false,
    uartClient: false,
    planningRuntime: false,
    optionalBackends: 0,
  };
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(reports, null, 2) + "\n");
console.log(JSON.stringify(reports));
