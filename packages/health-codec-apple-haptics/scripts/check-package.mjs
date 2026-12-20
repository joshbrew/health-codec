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
  "Package.swift",
  "Sources/HealthCodecAppleHaptics/CoreHapticsSession.swift",
  "Sources/HealthCodecAppleHaptics/WebKitCoreHaptics.swift",
  "Tests/HealthCodecAppleHapticsTests/ContractTests.swift",
  "README.md",
  "NOTICE",
  "source.json",
  "UIKIT.md",
  "Sources/HealthCodecUIKitFeedback/UIKitFeedbackSession.swift",
  "Sources/HealthCodecUIKitFeedback/WebKitUIKitFeedback.swift",
  "WATCHKIT.md",
  "Sources/HealthCodecWatchKitFeedback/WatchKitFeedbackSession.swift",
  "Sources/HealthCodecWatchKitFeedbackRelay/WatchKitFeedbackRelay.swift",
  "Sources/HealthCodecWatchKitFeedbackRelay/WebKitWatchKitFeedback.swift",
  "GAMECONTROLLER.md",
  "Sources/HealthCodecGameControllerHaptics/GameControllerHapticsHub.swift",
  "Sources/HealthCodecGameControllerHaptics/WebKitGameControllerHaptics.swift",
  "APPKIT.md",
  "Sources/HealthCodecAppKitFeedback/AppKitFeedbackSession.swift",
  "Sources/HealthCodecAppKitFeedback/WebKitAppKitFeedback.swift",
])
  assert.ok(files.includes(p), p);
for (const p of files)
  assert.ok(
    /(?:\.(?:swift|md|json|mjs)|(?:^|\/)NOTICE)$/.test(p) &&
      !/(?:node_modules|\.build|\.temp|\.env)/.test(p),
    p,
  );
const proof = {
  package: archive.name,
  files: archive.entryCount,
  sourceOnly: true,
  dependencies: 0,
  sdk: false,
  compiled: false,
  published: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
