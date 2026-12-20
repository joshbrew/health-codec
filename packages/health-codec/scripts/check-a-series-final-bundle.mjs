import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url)),
  report = {};
for (const [name, entry] of [
  ["serial", "export const device=mindrayAseriesSerialDevice();"],
  ["observations", "export const parse=parseMindrayAseriesObservations;"],
]) {
  const result = await build({
    absWorkingDir: root,
    stdin: {
      contents: `import {mindrayAseriesSerialDevice,parseMindrayAseriesObservations} from 'health-codec/clinical/mindray-a-series';${entry}`,
      resolveDir: root,
      sourcefile: "single-a-series-" + name + ".mjs",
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
    ),
    code = result.outputFiles[0].text;
  assert.ok(
    !used.some((p) =>
      /node_modules|health-codec-node|cloud\/|workers\/|local\/(bangle|polar|wear)/.test(
        p,
      ),
    ),
  );
  if (name === "serial")
    assert.ok(
      !code.includes("MNDRY_EVT_ANES_HEATING_MODULE_FAILURE"),
      "Unused Ethernet catalog leaked into serial-only bundle",
    );
  else
    assert.ok(
      !code.includes("checksumText"),
      "Unused serial codec leaked into observation-only bundle",
    );
  report[name] = {
    bytes: result.outputFiles[0].contents.length,
    contributingModules: used.length,
    otherDevices: false,
    optionalBackends: 0,
    unusedProtocolRemoved: true,
  };
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
