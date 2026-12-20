import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const root = fileURLToPath(new URL("../../../", import.meta.url)),
  sdk = process.env.HEALTH_CODEC_SENSEGLOVE_INCLUDE_DIR;
if (!sdk)
  throw Error(
    "Select an existing pinned SGCore include directory. No SDK download occurs.",
  );
if (process.platform !== "win32")
  throw Error(
    "This development proof uses MSVC;source CMake targets are portable.",
  );
const manifest = JSON.parse(
  await readFile(
    new URL("../src/integrations/senseglove/source.json", import.meta.url),
    "utf8",
  ),
);
for (const [p, h] of Object.entries(manifest.headerHashes))
  assert.equal(
    createHash("sha256")
      .update(
        (await readFile(resolve(sdk, p), "utf8"))
          .replaceAll("\r\n", "\n")
          .trimEnd() + "\n",
      )
      .digest("hex"),
    h,
    p,
  );
const vs = execFileSync(
    "C:/Program Files (x86)/Microsoft Visual Studio/Installer/vswhere.exe",
    ["-products", "*", "-latest", "-property", "installationPath"],
    { encoding: "utf8" },
  ).trim(),
  work = resolve(root, ".temp/senseglove-native-proof");
await mkdir(work, { recursive: true });
const include = resolve(root, "packages/health-codec-senseglove/include"),
  source = resolve(root, "packages/health-codec-senseglove/src"),
  test = resolve(
    root,
    "packages/health-codec-senseglove/tests/service_test.cpp",
  ),
  batch = resolve(work, "compile.cmd");
await writeFile(
  batch,
  '@call "' +
    resolve(vs, "VC/Auxiliary/Build/vcvars64.bat") +
    '" >nul\r\n@cl /nologo /O2 /EHsc /std:c++17 /W4 /I"' +
    include +
    '" "' +
    resolve(source, "service.cpp") +
    '" "' +
    test +
    '" /Fe:proof.exe\r\n@if errorlevel 1 exit /b %errorlevel%\r\n@cl /nologo /EHsc /std:c++17 /W4 /Zs /I"' +
    include +
    '" /I"' +
    resolve(sdk) +
    '" "' +
    resolve(source, "sgcore_backend.cpp") +
    '"\r\n',
);
execFileSync("cmd.exe", ["/d", "/s", "/c", batch], {
  cwd: work,
  stdio: "inherit",
});
const proof = JSON.parse(
  execFileSync(resolve(work, "proof.exe"), [], {
    cwd: work,
    encoding: "utf8",
    timeout: 15000,
  }),
);
assert.ok(proof.nativeOwnerChecks >= 30);
const result = {
  ...proof,
  pinnedSdkHeaderCompilation: true,
  vendorBinariesInstalled: false,
};
if (process.env.HEALTH_CODEC_SENSEGLOVE_NATIVE_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_SENSEGLOVE_NATIVE_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
