import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const root = fileURLToPath(new URL("../", import.meta.url)),
  cli =
    process.env.npm_execpath ??
    join(dirname(process.execPath), "node_modules/npm/bin/npm-cli.js");
const r = spawnSync(
  process.execPath,
  [cli, "pack", "--dry-run", "--ignore-scripts", "--json"],
  { cwd: root, encoding: "utf8", windowsHide: true, timeout: 30000 },
);
assert.equal(r.status, 0, r.stderr);
const [archive] = JSON.parse(r.stdout),
  files = archive.files.map((f) => f.path);
for (const p of [
  "package.json",
  "source.json",
  "README.md",
  "NOTICE",
  "src/Contracts.cs",
  "src/NativeNumbers.cs",
  "src/InputSession.cs",
  "src/WinRtInputBackend.cs",
  "src/WireJson.cs",
  "src/InputFrameChannel.cs",
  "src/InputWebViewBinding.cs",
  "tests/WireChecks.cs",
  "tests/FrameChecks.cs",
  "example/Demo.cs",
  "example/web/demo.ts",
  "example/web/index.html",
  "example/web/tsconfig.json",
  "scripts/build-demo.mjs",
  "tests/OwnerChecks.cs",
  "tests/SdkSignatures.cs",
  "scripts/check-sdk.mjs",
  "scripts/check-package.mjs",
])
  assert.ok(files.includes(p), p);
for (const p of files)
  assert.ok(
    /(?:\.(?:cs|mjs|md|json|html|ts)|(?:^|\/)NOTICE)$/.test(p) &&
      !/(?:node_modules|\.temp|\.env|\.dll|\.exe|\.winmd|\.pdb)/i.test(p),
    p,
  );
const proof = {
  package: archive.name,
  files: archive.entryCount,
  sourceOnly: true,
  sdkIncluded: false,
  compiledBinariesIncluded: false,
  dependencies: 0,
  published: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
