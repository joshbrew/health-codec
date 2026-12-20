import { build } from "esbuild";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
const root = fileURLToPath(new URL("../", import.meta.url));
const report = {};
for (const [name, selected] of [
  ["sidecar", "parseClariusMetadata,openClariusSidecar,clariusSidecarDevice"],
  ["raw", "openClariusRaw,clariusRawDevice"],
]) {
  const r = await build({
    absWorkingDir: root,
    stdin: {
      contents: `export {${selected}} from 'health-codec/files/clarius';`,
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
      ["dist/files/binary.js", "dist/files/clarius.js"].includes(p),
    ),
    JSON.stringify(modules),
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
    yamlBackend: false,
    rawSelectIncludesYamlParser: name === "raw" ? false : undefined,
  };
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
