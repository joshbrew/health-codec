import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { inspectTmsiSagaRuntime } from "health-codec-node/tmsi/saga";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
process.env.HEALTH_CODEC_PLUX_TEST_PYTHON = process.argv[2];
const runtime = await inspectTmsiSagaRuntime({
  pythonExecutable: process.argv[2],
  libraryPath: join(tmpdir(), "normal.dll"),
  librarySha256: "a".repeat(64),
  bridgePath: fileURLToPath(new URL("./tmsi_saga_fixture.py", import.meta.url)),
});
assert.equal(runtime.structSizes.TMSiDevList, 12);
const host = await startHealthDemoWorker({
  moduleUrl: new URL("./tmsi-saga-server-fixture.mjs", import.meta.url),
  ownerId: "fixture-owner",
  deviceIds: ["board"],
  allowedOrigins: [],
  sockets: false,
});
let client;
try {
  client = await connectHealthServer(host.url, { token: host.token });
  const board = await client.start("board"),
    r = await board.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.words[3][0], 0xffffffff);
  assert.equal(r.raw.words[1][0], 0x7fc12345);
  assert.equal(r.data.eeg.unit, "device-native");
  assert.equal((await board.command("getFullStatus", {})).data.clock.Year, 126);
  assert.equal(
    (await board.command("getSensors", {})).data[0].SensorMetaData.length,
    128,
  );
  await assert.rejects(
    board.command("setConfiguration", {}),
    (e) => e.code === "forbidden",
  );
  await board.disconnect();
} finally {
  await client?.close();
  await host.close();
}
console.log(
  JSON.stringify({
    actualCtypesForeignCallTrampolines: true,
    rawFloat32Words: true,
    ownedCommonProjection: true,
    nativeReadOnlyDiagnostics: true,
    acquisitionWorkerHttp: true,
    explicitCommandAllowlist: true,
    optionalBackendsInstalled: 0,
    vendorSdkLoaded: false,
    physicalHardware: false,
  }),
);
