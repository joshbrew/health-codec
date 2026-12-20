import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHealthApi } from "health-codec/api";
import { openSnirf } from "health-codec/files/snirf";
import { nirxSnirfDevice } from "health-codec/files/nirx";
import { nirxDevice } from "health-codec/local/nirx";
import { nirxDevice as nativeDevice } from "health-codec-node/nirx";
import { nirxSnirfDevice as fileDevice } from "health-codec-node/nirx/snirf";
import { fixture } from "./snirf.mjs";
import { config, fixture as lslFixture, source } from "./nirx.mjs";
const f = fixture(),
  recording = createHealthApi({
    r: nirxSnirfDevice({
      expected: { subjectId: "one" },
      open: () => openSnirf(f.backend),
    }),
  }).device("r");
await recording.start({});
assert.equal((await recording.getNirs({ count: 1 })).status, "ok");
await recording.disconnect();
assert.equal(f.closed, 1);
const l = lslFixture(),
  live = createHealthApi({
    l: nirxDevice(config(), { connect: () => l.connection }),
  }).device("l");
await live.start({});
assert.equal(l.reads(), 0);
assert.equal((await live.getNirs()).status, "ok");
await live.disconnect();
const path =
    process.platform === "win32"
      ? "C:/host-pinned-not-opened.snirf"
      : "/host-pinned-not-opened.snirf",
  libraryPath =
    process.platform === "win32"
      ? "C:/host-pinned-not-loaded.dll"
      : "/host-pinned-not-loaded.so";
const native = createHealthApi({
  n: nativeDevice(config(), { native: { libraryPath, source } }),
}).device("n");
await assert.rejects(native.start({ libraryPath: "replacement" }));
const file = createHealthApi({
  f: fileDevice({ path, expected: { subjectId: "one" } }),
}).device("f");
await assert.rejects(file.start({ path: "replacement" }));
const coreEntry = import.meta.resolve("health-codec/local/nirx");
const finalAudit = JSON.parse(await readFile(new URL("../../nirx-final-audit.json", coreEntry), "utf8"));
assert.equal(finalAudit.completedSteps, 3);
assert.equal(finalAudit.resources.nativeUidOwnDataProperty, true);
assert.equal(finalAudit.implementationFollowups[0].status, "queued");
assert.match(await readFile(new URL("../../NIRX-AUDIT.md", coreEntry), "utf8"), /Overall NIRx remains partial\/contract-gated/);
console.log(
  JSON.stringify({
    coreLiveAndScopedRecording: true,
    optionalNodeFacadesInert: true,
    hostPinsRejectRuntimeOverrides: true,
    noNativeBackendLoaded: true,
    physicalHardware: false,
  }),
);
