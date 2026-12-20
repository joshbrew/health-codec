import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createHealthApi } from "health-codec/api";
import {
  realSenseDevice,
  createRealSense,
  findRealSenseDevices,
  inspectRealSense,
} from "health-codec-node/realsense";
const directory = fileURLToPath(new URL("./records/", import.meta.url));
await mkdir(directory);
const runtime = {
  pythonExecutable: process.argv[2],
  bridgePath: fileURLToPath(new URL("./realsense_fixture.py", import.meta.url)),
};
assert.equal((await findRealSenseDevices(runtime)).devices.length, 1);
const selection = (
  await inspectRealSense({
    ...runtime,
    serial: "FIX-package",
    sensorIndex: 0,
    offset: 0,
    limit: 1,
  })
).profiles[0].selection;
const options = {
  ...runtime,
  serial: "FIX-package",
  source: {
    targetUserId: "owner",
    connectionId: "record",
    deviceId: "synthetic",
    transport: "native",
  },
  streams: [selection],
  metadata: [0, 1],
  writableOptions: [{ sensorIndex: 0, optionId: 0 }],
  recording: { directory, fileName: "session.bag", container: "ros1-bag" },
};
const d = createHealthApi({ camera: realSenseDevice(options) }).device(
  "camera",
);
await d.start({});
try {
  const c = d.api.connection();
  assert.equal((await d.getProfile()).data.profile.acquisition, "recording");
  assert.equal(
    (await c.listOptions({ sensorIndex: 0, offset: 0, limit: 1 })).total,
    3,
  );
  assert.equal(
    (await c.setOption({ sensorIndex: 0, optionId: 0, value: 12 })).value,
    12,
  );
  assert.equal((await c.recordingPause()).paused, true);
  await c.recordingResume();
  const r = await d.getImaging();
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging.records[0].bytes, r.raw.records[0].bytes);
  assert.equal(r.data.imaging.records[0].frameNumber, 9223372036854775809n);
  assert.equal(
    r.data.imaging.records[0].metadata[0].value,
    9223372036854775813n,
  );
  assert.deepEqual(
    [...r.data.imaging.records[0].bytes],
    [0, 1, 2, 3, 250, 251, 4, 5, 6, 7, 252, 253],
  );
} finally {
  await d.disconnect();
}
const closed = d.api.lastCloseResult;
assert.equal(closed.forced, false);
assert.equal(closed.exitCode, 0);
assert.equal(closed.recording.status, "published");
assert.ok(
  (await readFile(closed.recording.path, "utf8")).endsWith(
    "finalized at native destruction",
  ),
);
const { recording, writableOptions, ...replayOptions } = options;
const replay = createRealSense({
  ...replayOptions,
  source: { ...options.source, connectionId: "playback" },
  playback: { path: closed.recording.path, startUs: 1000 },
});
try {
  await replay.ready;
  assert.equal(replay.metadata().acquisition, "playback");
  assert.equal((await replay.playbackStatus()).positionNs, 1000000);
  assert.equal(await replay.read(), null);
  await replay.playbackResume();
  assert.equal((await replay.read()).records[0].stream, "depth");
  await replay.playbackPause();
} finally {
  assert.equal((await replay.close()).forced, false);
}
console.log(
  JSON.stringify({
    installedPublicImports: "passed",
    discoveryInspection: "passed",
    ownedScalarControls: "passed",
    acquisitionAndPadding: "passed",
    recordingPublication: "passed",
    pausedPlayback: "passed",
    cleanup: "passed",
    vendorSdkExecuted: false,
  }),
);
