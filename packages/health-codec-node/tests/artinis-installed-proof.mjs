import assert from "node:assert/strict";
import { createHealthApi } from "health-codec/api";
import { openSnirf } from "health-codec/files/snirf";
import { artinisSnirfDevice } from "health-codec/files/artinis";
import { artinisDevice } from "health-codec/local/artinis";
import { artinisDevice as nativeDevice } from "health-codec-node/artinis";
import { artinisSnirfDevice as fileDevice } from "health-codec-node/artinis/snirf";
import { fixture } from "./snirf.mjs";
import { config, fixture as lslFixture, source } from "./artinis.mjs";
const f = fixture(),
  recording = createHealthApi({
    r: artinisSnirfDevice({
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
    l: artinisDevice(config(), { connect: () => l.connection }),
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
console.log(
  JSON.stringify({
    coreLiveAndScopedRecording: true,
    optionalNodeFacadesInert: true,
    hostPinsRejectRuntimeOverrides: true,
    noNativeBackendLoaded: true,
    physicalHardware: false,
  }),
);
