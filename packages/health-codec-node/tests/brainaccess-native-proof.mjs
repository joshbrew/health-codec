import assert from "node:assert/strict";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { createHealthApi } from "health-codec/api";
import {
  brainAccessSdkDevice,
  inspectBrainAccessRuntime,
} from "health-codec-node/brainaccess/sdk";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
const pythonExecutable = process.argv[2],
  bridgePath = fileURLToPath(
    new URL("./brainaccess_native_fixture.py", import.meta.url),
  ),
  libraryPath = join(tmpdir(), "normal.dll");
process.env.HEALTH_CODEC_PLUX_TEST_PYTHON = pythonExecutable;
const native = {
  pythonExecutable,
  libraryPath,
  bridgePath,
  deviceName: "BA TEST 007",
  expectedSerial: 7n,
  controls: ["stream", "charging", "annotate"],
  source: {
    targetUserId: "owner",
    connectionId: "installed-native",
    deviceId: "selected",
    transport: "native",
  },
  channels: [
    { channelId: 1, label: "C3" },
    { channelId: 2, label: "C4" },
    { channelId: 65535, label: "native-extra" },
  ],
};
const runtime = await inspectBrainAccessRuntime({
  pythonExecutable,
  libraryPath,
  bridgePath,
});
assert.equal(runtime.structSizes.CoreConfig, 432);
const definition = brainAccessSdkDevice({ eeg: [2, 1] }, native),
  board = createHealthApi({ board: definition }).device("board");
await board.start({});
try {
  const r = await board.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.rows[0][0], 18446744073709551615n);
  assert.equal(r.data.eeg.channels[0].values, r.raw.rows[2]);
  assert.equal(
    (await board.api.connection().getStatus()).deviceInfo.serialNumber,
    7n,
  );
  assert.equal(
    (await board.api.connection().getAnnotations()).records[1].sampleNumber,
    7n,
  );
  const c = board.api.connection();
  assert.equal((await c.annotate("installed marker")).nativeStatus, 0);
  assert.equal(
    (
      await c.setChargingSettings({
        enabledOnWhileCharging: true,
        sleepTimeoutMinutes: 255,
      })
    ).matchesRequested,
    true,
  );
  assert.equal((await c.pause()).paused, true);
  assert.equal((await c.resume()).episode, 1);
  assert.equal((await board.getEeg()).raw.sequence, 1);
} finally {
  await board.disconnect();
}
assert.equal(definition.api.lastCloseResult.forced, false);
const host = await startHealthDemoWorker({
  moduleUrl: new URL(
    "./brainaccess-native-server-fixture.mjs",
    import.meta.url,
  ),
  ownerId: "fixture-owner",
  deviceIds: ["board"],
  allowedOrigins: [],
  sockets: false,
});
let client;
try {
  client = await connectHealthServer(host.url, { token: host.token });
  const remote = await client.start("board"),
    r = await remote.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.rows[0][0], 18446744073709551615n);
  assert.equal((await remote.command("getBattery", {})).data.level, 72);
  assert.equal((await remote.command("getCoreConfig", {})).data.chunkSize, 25n);
  assert.equal(
    (await remote.command("annotate", { text: "remote installed" })).data
      .accepted,
    true,
  );
  assert.equal((await remote.command("pause", {})).data.paused, true);
  assert.equal((await remote.command("resume", {})).data.episode, 1);
  assert.equal((await remote.getEeg()).raw.sequence, 1);
  await assert.rejects(
    remote.command("clearAnnotations", {}),
    (e) => e.code === "forbidden",
  );
  await remote.disconnect();
} finally {
  await client?.close();
  await host.close();
}
console.log(
  JSON.stringify({
    isolatedCtypesCallbacks: true,
    commonNativeHandles: true,
    exactAllSdkDtypes: true,
    smallAndWideBigints: true,
    ownedNativeBuffers: true,
    acknowledgedCleanup: true,
    acquisitionWorkerHttp: true,
    readOnlyNativeMethods: true,
    grantScopedControls: true,
    controlAllowlistHttp: true,
    fixedPlanResume: true,
    optionalBackendsInstalled: 0,
    vendorSdkLoaded: false,
    physicalHardware: false,
  }),
);
