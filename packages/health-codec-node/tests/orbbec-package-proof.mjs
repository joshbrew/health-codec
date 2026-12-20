import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createHealthApi } from "health-codec/api";
import {
  orbbecDevice,
  createOrbbec,
  findOrbbecDevices,
  inspectOrbbec,
} from "health-codec-node/orbbec";
const directory = fileURLToPath(new URL("./records/", import.meta.url));
await mkdir(directory);
const source = {
  targetUserId: "owner",
  connectionId: "installed",
  deviceId: "camera",
  transport: "native",
};
const common = { pythonExecutable: process.argv[2], timeoutMs: 5000 };
const results = [];
for (const sdk of ["v1", "v2"]) {
  const runtime = {
    ...common,
    sdk,
    bridgePath: fileURLToPath(
      new URL(
        sdk === "v1" ? "./orbbec_v1_fixture.py" : "./orbbec_fixture.py",
        import.meta.url,
      ),
    ),
    ...(sdk === "v1"
      ? { binding: { path: process.argv[2], sha256: "0".repeat(64) } }
      : {}),
  };
  assert.equal((await findOrbbecDevices(runtime)).devices.length, 1);
  const selection = (
    await inspectOrbbec({
      ...runtime,
      serial: "FIX-package",
      sensorIndex: 0,
      offset: 0,
      limit: 1,
    })
  ).profiles[0].selection;
  const options = {
    ...runtime,
    source,
    serial: "FIX-package",
    streams: [selection],
    metadata: [0, 1],
    rawMetadata: true,
    writableProperties: [
      { propertyId: 10, kind: "bool" },
      { propertyId: 11, kind: "int" },
    ],
    ...(sdk === "v2"
      ? { recording: { directory, fileName: "session.bag" } }
      : {}),
  };
  const d = createHealthApi({ camera: orbbecDevice(options) }).device("camera");
  await d.start({});
  try {
    const c = d.api.connection(),
      p = (await d.getProfile()).data.profile;
    assert.equal(p.sdk, sdk);
    assert.equal(p.wrapperVersion, sdk === "v1" ? null : "2.1.3");
    assert.equal(p.acquisition, sdk === "v1" ? "live" : "recording");
    assert.equal((await c.listProperties({ offset: 0, limit: 5 })).total, 5);
    assert.equal(
      (await c.setProperty({ propertyId: 11, kind: "int", value: 12 })).value,
      12,
    );
    const bool = await c.setProperty({
      propertyId: 10,
      kind: "bool",
      value: true,
    });
    assert.equal(bool.value, true);
    if (sdk === "v1") assert.equal(bool.range, null);
    if (sdk === "v2") {
      assert.equal((await c.recordingPause()).paused, true);
      await c.recordingResume();
    }
    const r = await d.getImaging();
    assert.equal(r.status, "ok");
    const f = r.data.imaging.records[0];
    assert.equal(f.bytes, r.raw.records.find((x) => x.kind === "video").bytes);
    assert.equal(f.deviceTimestampUs, 9223372036854775810n);
    assert.equal(f.strideBytes, null);
    assert.deepEqual(
      [...f.bytes],
      [0, 1, 2, 3, 250, 251, 4, 5, 6, 7, 252, 253],
    );
    if (sdk === "v1") assert.equal(f.pixelType, null);
  } finally {
    await d.disconnect();
  }
  const close = d.api.lastCloseResult;
  assert.equal(close.forced, false);
  assert.equal(close.exitCode, 0);
  if (sdk === "v2") {
    assert.equal(close.recording.status, "published");
    assert.ok(
      (await readFile(close.recording.path, "utf8")).endsWith(
        "finalized after native stop",
      ),
    );
    const { recording, writableProperties, ...fileOptions } = options;
    const replay = createOrbbec({
      ...fileOptions,
      source: { ...source, connectionId: "playback" },
      playback: { path: close.recording.path, startMs: 5 },
    });
    try {
      await replay.ready;
      assert.equal(replay.metadata().acquisition, "playback");
      assert.equal((await replay.playbackStatus()).positionMs, 5);
      await replay.playbackResume();
      assert.ok((await replay.read()).records.some((x) => x.kind === "video"));
      await replay.playbackPause();
    } finally {
      assert.equal((await replay.close()).forced, false);
    }
  }
  results.push({
    sdk,
    installedPublicImports: "passed",
    discoveryInspection: "passed",
    nativePropertyControls: "passed",
    rawClockPaddingCommon: "passed",
    recordingPlayback:
      sdk === "v2" ? "passed" : "unsupported per legacy contract",
    cleanup: "passed",
  });
}
console.log(
  JSON.stringify({
    results,
    vendorSdkExecuted: false,
    optionalBackendsInstalled: false,
  }),
);
