import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const root = fileURLToPath(new URL("../", import.meta.url)),
  r = await build({
    absWorkingDir: root,
    stdin: {
      contents: "export * from 'health-codec/local/windows-input-haptics';",
      resolveDir: root,
    },
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    write: false,
    metafile: true,
  });
const modules = Object.values(r.metafile.outputs)
  .flatMap((o) =>
    Object.entries(o.inputs)
      .filter(([, v]) => v.bytesInOutput > 0)
      .map(([p]) => p.replaceAll("\\", "/")),
  )
  .filter((p) => p !== "<stdin>");
assert.deepEqual(
  modules.slice().sort(),
  [
    "dist/api/index.js",
    "dist/local/haptics-owner.js",
    "dist/local/haptics-cue-session.js",
    "dist/local/windows-input-haptics.js",
    "dist/local/haptics-port.js",
  ].sort(),
);
assert.ok(r.outputFiles[0].contents.length < 40000);
const proof = {
  bytes: r.outputFiles[0].contents.length,
  modules,
  windowsSDK: false,
  nativePackage: false,
  node: false,
  otherIntegrations: false,
  backendInstalled: false,
};
const selected=await build({absWorkingDir:root,stdin:{contents:"export{connectWindowsInputHaptics,createWindowsInputHapticsBridge,windowsInputHapticsDevice}from'health-codec/local/windows-input-haptics';",resolveDir:root},bundle:true,format:"esm",platform:"browser",target:"es2022",write:false,metafile:true});
const selectedModules=Object.values(selected.metafile.outputs).flatMap(o=>Object.entries(o.inputs).filter(([,v])=>v.bytesInOutput>0).map(([p])=>p.replaceAll("\\","/"))).filter(p=>p!=="<stdin>");
assert.deepEqual(selectedModules.slice().sort(),["dist/api/index.js","dist/local/haptics-owner.js","dist/local/haptics-cue-session.js","dist/local/windows-input-haptics.js"].sort());
proof.clientOnly={bytes:selected.outputFiles[0].contents.length,modules:selectedModules,frameTransport:false,backendInstalled:false};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
