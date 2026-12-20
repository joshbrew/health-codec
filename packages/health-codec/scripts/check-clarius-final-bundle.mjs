import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url)),
  report = {};
for (const [name, entry, exports] of [
  ["raw", "files/clarius", "openClariusRaw,clariusRawDevice"],
  ["sidecar", "files/clarius", "openClariusSidecar,clariusSidecarDevice"],
  ["callback", "local/clarius", "clariusCastDevice,captureClariusCastEvent"],
  ["source", "local/clarius", "clariusCastSourceDevice"],
]) {
  const r = await build({
    absWorkingDir: root,
    stdin: {
      contents: `export {${exports}} from 'health-codec/${entry}';`,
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
    modules.every(
      (p) =>
        p === `dist/${entry}.js` ||
        (entry.startsWith("files/") && p === "dist/files/binary.js"),
    ),
  );
  assert.ok(
    !/node:|navigator\.|castInit|solumInit|import\(/.test(
      r.outputFiles[0].text,
    ),
  );
  if (name === "raw")
    assert.ok(!r.outputFiles[0].text.includes("parseNativeYaml"));
  report[name] = {
    bytes: r.outputFiles[0].contents.length,
    modules,
    otherDeviceProfiles: false,
    hardwareSdk: false,
    optionalBackend: false,
  };
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
