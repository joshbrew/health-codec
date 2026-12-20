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
  "src/main/java/org/healthcodec/haptics/AndroidViewFeedbackSession.java",
  "src/main/java/org/healthcodec/haptics/ViewFeedbackCatalog.java",
  "src/main/java/org/healthcodec/haptics/AndroidVibratorSession.java",
  "src/main/java/org/healthcodec/haptics/VibratorEffectSpec.java",
  "VIBRATOR.md",
  "MANAGER.md",
  "ENVELOPES.md",
  "ACTUATOR-WEBVIEW.md",
  "src/main/java/org/healthcodec/haptics/HapticsWebViewChannel.java",
  "src/main/java/org/healthcodec/haptics/HapticsWireHeader.java",
  "src/main/java/org/healthcodec/haptics/AndroidActuatorWebView.java",
  "tests/org/healthcodec/haptics/WireChecks.java",
  "tests/org/healthcodec/haptics/ActuatorWorkerChecks.java",
  "tests/jvm-shims/README.md",
  "tests/jvm-shims/android/content/Context.java",
  "tests/jvm-shims/android/os/Build.java",
  "tests/jvm-shims/android/os/SystemClock.java",
  "tests/jvm-shims/org/json/JSONObject.java",
  "example/app/src/main/java/org/healthcodec/haptics/demo/ActuatorDemoActivity.java",
  "example/web/actuator.ts",
  "example/web/actuator.html",
  "src/main/java/org/healthcodec/haptics/HapticsNativeNumbers.java",
  "src/main/java/org/healthcodec/haptics/VibratorEnvelopeSpec.java",
  "src/main/java/org/healthcodec/haptics/VibratorFrequencyQueries.java",
  "tests/org/healthcodec/haptics/NativeNumberChecks.java",
  "src/main/java/org/healthcodec/haptics/AndroidVibratorManagerSession.java",
  "src/main/java/org/healthcodec/haptics/AndroidActuatorSession.java",
  "src/main/java/org/healthcodec/haptics/ActuatorLease.java",
  "src/main/java/org/healthcodec/haptics/VibratorCapabilities.java",
  "tests/org/healthcodec/haptics/ActuatorLeaseChecks.java",
  "example/vibrator/AndroidManifest.xml",
  "src/main/AndroidManifest.xml",
  "build.gradle",
  "WEBVIEW.md",
  "src/main/java/org/healthcodec/haptics/AndroidViewFeedbackWebView.java",
  "src/main/java/org/healthcodec/haptics/HapticsPortJson.java",
  "example/app/src/main/java/org/healthcodec/haptics/demo/HapticsDemoActivity.java",
  "example/web/demo.ts",
  "example/web/index.html",
  "tests/org/healthcodec/haptics/PortJsonChecks.java",
  "README.md",
  "source.json",
  "NOTICE",
  "scripts/check-sdk.mjs",
])
  assert.ok(files.includes(p), p);
for (const p of files)
  assert.ok(
    /(?:\.(?:java|xml|gradle|md|json|mjs|ts|html)|(?:^|\/)NOTICE)$/.test(p) &&
      !/(?:node_modules|\.temp|\.env|\.jar|\.dex|\.aar|\.class)/.test(p),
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
