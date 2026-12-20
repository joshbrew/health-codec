import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import {
  createRealSense,
  realSenseDevice,
  findRealSenseDevices,
  inspectRealSense,
} from "health-codec-node/realsense";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
import { mkdtemp, readFile, writeFile, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
const source = {
  targetUserId: "owner",
  connectionId: "rs-test",
  deviceId: "camera",
  transport: "native",
};
export const streams = [
  {
    sensorIndex: 0,
    index: 0,
    fps: 30,
    stream: "depth",
    format: "z16",
    width: 2,
    height: 2,
  },
  {
    sensorIndex: 0,
    index: 0,
    fps: 30,
    stream: "color",
    format: "rgb8",
    width: 2,
    height: 2,
  },
  {
    sensorIndex: 1,
    index: 0,
    fps: 200,
    stream: "accel",
    format: "motion_xyz32f",
  },
  {
    sensorIndex: 1,
    index: 0,
    fps: 200,
    stream: "gyro",
    format: "motion_xyz32f",
  },
];
const runtime = {
  pythonExecutable: pythonPath,
  bridgePath: fileURLToPath(new URL("./realsense_fixture.py", import.meta.url)),
  timeoutMs: 3000,
  closeTimeoutMs: 1000,
};
const options = (mode = "normal", more = {}) => ({
  ...runtime,
  source,
  serial: "FIX-" + mode,
  streams,
  metadata: [0, 1],
  ...more,
});
const code = (c) => (e) => e.code === c;
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
test("real CPython strided copy preserves complete padded rows,SDK motion bytes,int64,calibration and native notification property", async () => {
  const c = createRealSense(options());
  try {
    await c.ready;
    const m = c.metadata();
    assert.equal(m.profiles.length, 4);
    assert.equal(m.extrinsics.length, 16);
    assert.equal(m.profiles[2].motionIntrinsics.data[0][3], 0.1);
    const b = await c.read();
    assert.equal(b.records.length, 6);
    const f = b.records[0];
    assert.equal(f.stream, "depth");
    assert.equal(f.stride, 6);
    assert.deepEqual(
      f.bytes,
      Uint8Array.of(0, 1, 2, 3, 250, 251, 4, 5, 6, 7, 252, 253),
    );
    assert.equal(f.frameNumber, 9223372036854775809n);
    assert.ok(Object.is(f.timestamp, -0));
    assert.equal(f.metadata[0].value, 9223372036854775813n);
    assert.equal(f.metadata[1].supported, false);
    assert.equal(f.metadata[1].value, null);
    const motion = b.records.find((r) => r.stream === "accel");
    assert.equal(motion.unit, "m/s^2");
    assert.ok(Object.is(motion.xyz[1], -0));
    assert.ok(Number.isNaN(motion.xyz[2]));
    assert.equal(motion.bytes.length, 12);
    const note = b.records.find((r) => r.kind === "notification");
    assert.equal(note.serializedData, "original\u0000log");
    assert.equal(await c.read(), null);
  } finally {
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.sensorsStopped, true);
    assert.equal(r.callbacksReleased, true);
    assert.equal(r.processExited, true);
    assert.equal(c.stats().receiveBufferBytes, 0);
  }
});
test("finite discovery and paged profiles are inert until explicitly called and return only after owned exit", async () => {
  const found = await findRealSenseDevices(runtime);
  assert.equal(found.devices.length, 1);
  assert.equal(found.close.processExited, true);
  const a = await inspectRealSense({
    ...runtime,
    serial: "FIX-inspect",
    sensorIndex: 0,
    offset: 0,
    limit: 1,
  });
  assert.equal(a.total, 2);
  assert.equal(a.profiles.length, 1);
  assert.equal(a.profiles[0].selection.stream, "depth");
  const b = await inspectRealSense({
    ...runtime,
    serial: "FIX-inspect",
    sensorIndex: 0,
    offset: 1,
    limit: 1,
  });
  assert.equal(b.profiles[0].selection.stream, "color");
  assert.equal(b.close.forced, false);
});
test("exact unsupported selection,missing camera,malformed stride and callback overflow fail before common readiness with cleanup", async () => {
  for (const [mode, more, expected] of [
    ["missing", {}, "ownership"],
    ["bad-stride", {}, "format"],
    ["overflow", { maxBufferedRecords: 1 }, "capacity"],
    ["unsupported", { streams: [{ ...streams[0], width: 3 }] }, "unsupported"],
    ["frame-limit", { maxFrameBytes: 1 }, "capacity"],
  ]) {
    const c = createRealSense(options(mode, more));
    await assert.rejects(c.ready, code(expected));
    const r = await c.close();
    assert.equal(r.processExited, true);
    assert.equal(r.forced, false);
  }
});
test("partial SDK start failure stops opened sensors and releases callbacks;failed cleanup remains explicit", async () => {
  const c = createRealSense(options("start-fail"));
  await assert.rejects(c.ready, code("device"));
  assert.equal((await c.close()).forced, false);
  const d = createRealSense(options("stop-fail"));
  await d.ready;
  const r = await d.close();
  assert.equal(r.forced, true);
  assert.equal(r.sensorsStopped, false);
  assert.equal(r.processExited, true);
});
test("removal fails closed instead of delivering stale buffered frames and preserves last native notification", async () => {
  const c = createRealSense(options("removed"));
  await c.ready;
  await delay(350);
  await assert.rejects(
    c.read(),
    (e) =>
      e.code === "device" &&
      e.nativeNotification?.serializedData === "original\u0000log",
  );
  assert.equal((await c.close()).forced, false);
});
test("native pending reads reject busy without killing the valid request;endpoint lease survives until process exit", async () => {
  const c = createRealSense(options("busy"));
  assert.throws(() => createRealSense(options("busy")), code("ownership"));
  await c.ready;
  const a = c.read();
  await assert.rejects(c.read(), code("busy"));
  await a;
  assert.equal(c.closed, false);
  await c.close();
  const d = createRealSense(options("busy"));
  await d.ready;
  await d.close();
});
test("idle lease and hung SDK startup are bounded;only owned helper is terminated", async () => {
  const c = createRealSense(options("idle", { leaseMs: 1000 }));
  await c.ready;
  for (let i = 0; i < 100 && !c.closed; i++) await delay(20);
  assert.equal(c.closed, true);
  assert.equal((await c.close()).forced, false);
  const d = createRealSense(
    options("hang", { timeoutMs: 300, closeTimeoutMs: 100 }),
  );
  await assert.rejects(d.ready, code("deadline"));
  assert.equal((await d.close()).forced, true);
});
test("common imaging/motion/video/event lexicon preserves mixed raw and host-pinned source without extra image copies", async () => {
  const input = options("common"),
    definition = realSenseDevice(input);
  input.serial = "OTHER";
  const d = createHealthApi({ camera: definition }).device("camera");
  await d.start({});
  const r = await d.getImaging();
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging.records[0].stream, "depth");
  assert.equal(r.data.imaging.records[0].bytes, r.raw.records[0].bytes);
  assert.equal(r.raw.source.targetUserId, "owner");
  assert.equal(r.raw.records.length, 6);
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
});
test("invalid resource options,hidden/accessor fields and remote selections reject without executing input getters", () => {
  let called = false;
  const v = options("input");
  Object.defineProperty(v, "serial", {
    get() {
      called = true;
      return "other";
    },
    enumerable: true,
  });
  for (const input of [
    v,
    options("input", { maxFrameBytes: Infinity }),
    options("input", { metadata: [0, 0] }),
    options("input", { streams: [{ ...streams[0], other: 1 }] }),
    options("input", { pythonExecutable: "python" }),
  ])
    assert.throws(() => createRealSense(input), code("input"));
  assert.equal(called, false);
});
test("native scalar options are paged and preserve raw range/value/nullable description;writes require pinned grants and read back actual SDK value", async () => {
  const c = createRealSense(
    options("options", {
      writableOptions: [
        { sensorIndex: 0, optionId: 0 },
        { sensorIndex: 0, optionId: 1 },
      ],
    }),
  );
  try {
    await c.ready;
    const p = await c.listOptions({ sensorIndex: 0, offset: 1, limit: 1 });
    assert.equal(p.total, 3);
    assert.equal(p.options[0].id, 1);
    const r = await c.getOption({ sensorIndex: 0, optionId: 1 });
    assert.ok(Number.isNaN(r.value));
    assert.equal(r.readOnly, true);
    assert.equal(r.valueDescription, null);
    assert.deepEqual(r.range, { min: 0, max: 100, step: 1, default: 10 });
    assert.ok(
      Object.is((await c.getOption({ sensorIndex: 0, optionId: 2 })).value, -0),
    );
    await assert.rejects(
      c.setOption({ sensorIndex: 0, optionId: 2, value: 15 }),
      code("ownership"),
    );
    await assert.rejects(
      c.setOption({ sensorIndex: 0, optionId: 1, value: 15 }),
      code("unsupported"),
    );
    await assert.rejects(
      c.setOption({ sensorIndex: 0, optionId: 0, value: 101 }),
      code("input"),
    );
    await assert.rejects(
      c.getOption({ sensorIndex: 0, optionId: 999 }),
      code("unsupported"),
    );
    assert.equal(c.closed, false);
    assert.equal(
      (await c.setOption({ sensorIndex: 0, optionId: 0, value: 15.2 })).value,
      15,
    );
  } finally {
    assert.equal((await c.close()).forced, false);
  }
});
test("option controls only address selected sensors and SDK write failure closes uncertain state without retry", async () => {
  const c = createRealSense(options("limited", { streams: [streams[0]] }));
  await c.ready;
  await assert.rejects(
    c.getOption({ sensorIndex: 1, optionId: 0 }),
    code("ownership"),
  );
  await assert.rejects(c.recordingPause(), code("unsupported"));
  await c.close();
  const d = createRealSense(
    options("write-fail", {
      writableOptions: [{ sensorIndex: 0, optionId: 0 }],
    }),
  );
  await d.ready;
  await assert.rejects(
    d.setOption({ sensorIndex: 0, optionId: 0, value: 12 }),
    code("device"),
  );
  assert.equal(d.closed, true);
  assert.equal((await d.close()).processExited, true);
});
test("recording publication waits for helper exit/destructor,checks container and hashes file;pause/resume and common native methods stay available", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hc-rs-record-"));
  try {
    const d = createHealthApi({
      camera: realSenseDevice(
        options("record", {
          recording: {
            directory,
            fileName: "session.bag",
            container: "ros1-bag",
          },
        }),
      ),
    }).device("camera");
    await d.start({});
    const c = d.api.connection();
    assert.equal((await c.recordingPause()).paused, true);
    assert.equal((await c.recordingResume()).paused, false);
    assert.equal((await d.getImaging()).status, "ok");
    await assert.rejects(readFile(join(directory, "session.bag")), {
      code: "ENOENT",
    });
    await d.disconnect();
    const r = d.api.lastCloseResult;
    assert.equal(r.recording.status, "published");
    assert.equal(r.forced, false);
    assert.equal(r.processExited, true);
    const bytes = await readFile(r.recording.path);
    assert.ok(bytes.toString().endsWith("finalized at native destruction"));
    assert.equal(r.recording.bytes, bytes.length);
    assert.equal(
      r.recording.sha256,
      createHash("sha256").update(bytes).digest("hex"),
    );
    assert.deepEqual(await readdir(directory), ["session.bag"]);
    assert.throws(
      () =>
        createRealSense(
          options("record", {
            recording: {
              directory,
              fileName: "session.bag",
              container: "ros1-bag",
            },
          }),
        ),
      code("ownership"),
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
test("recording rejects mismatched SDK container,oversized file,racing destination and unclean native stop without overwriting or discarding recovery data", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hc-rs-record-reject-"));
  try {
    for (const [mode, more, expected] of [
      ["ros2", {}, "format"],
      ["small", { maxBytes: 1 }, "capacity"],
      ["race", {}, "ownership"],
      ["stop-fail", {}, "unclean-close"],
      ["exit-fail", {}, "unclean-close"],
      ["sidecar", {}, "format"],
    ]) {
      const fileName = mode + ".bag";
      const c = createRealSense(
        options(mode, {
          recording: { directory, fileName, container: "ros1-bag", ...more },
        }),
      );
      await c.ready;
      if (mode === "race")
        await writeFile(join(directory, fileName), "existing host data");
      const a = c.close(),
        b = c.close();
      assert.equal(a, b);
      const r = await a;
      assert.equal(r.forced, true);
      assert.equal(r.recording.status, "unpublished");
      assert.equal(r.recording.reason, expected);
      assert.ok((await readFile(r.recording.stagingPath)).length > 0);
      if (mode === "race")
        assert.equal(
          await readFile(join(directory, fileName), "utf8"),
          "existing host data",
        );
      else
        await assert.rejects(readFile(join(directory, fileName)), {
          code: "ENOENT",
        });
    }
    const c = createRealSense(
      options("ros2", {
        recording: { directory, fileName: "valid.db3", container: "ros2-db3" },
      }),
    );
    await c.ready;
    assert.equal((await c.close()).recording.status, "published");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
test("playback is paused before opening exact recorded streams,initial seek is microseconds;native position is lossless and inspection/unload share the workflow", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hc-rs-playback-")),
    path = join(directory, "session.bag");
  await writeFile(path, "original fake SDK recording");
  try {
    const c = createRealSense(
      options("playback", { playback: { path, startUs: 12345 } }),
    );
    assert.throws(
      () => createRealSense(options("same-file", { playback: { path } })),
      code("ownership"),
    );
    await c.ready;
    assert.equal(await c.read(), null);
    const status = await c.playbackStatus();
    assert.equal(status.positionNs, 12345000);
    assert.equal(status.durationUs, 2000345);
    assert.equal(status.realTime, false);
    const playing = await c.playbackResume();
    assert.equal(playing.positionNs, 9223372036854775811n);
    assert.equal((await c.read()).records.length, 6);
    assert.equal((await c.playbackPause()).status.id, 2);
    assert.equal((await c.close()).forced, false);
    const p = await inspectRealSense({
      ...runtime,
      serial: "FIX-playback-inspect",
      playback: { path },
      limit: 1,
    });
    assert.equal(p.profiles.length, 1);
    assert.equal(p.close.forced, false);
    const b = createRealSense(
      options("playback-range", { playback: { path, startUs: 3000000 } }),
    );
    await assert.rejects(b.ready, code("input"));
    assert.equal((await b.close()).forced, false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
test("setup is inert and rejects incompatible modes,invalid file paths,duplicate grants and accessor-based control inputs before side effects", async () => {
  let called = false;
  const bad = { sensorIndex: 0, optionId: 0 };
  Object.defineProperty(bad, "value", {
    enumerable: true,
    get() {
      called = true;
      return 2;
    },
  });
  const input = options("inert", {
    playback: { path: join(tmpdir(), "missing-rs.bag") },
  });
  assert.ok(realSenseDevice(input));
  for (const extra of [
    { writableOptions: [{ sensorIndex: 5, optionId: 0 }] },
    {
      writableOptions: [
        { sensorIndex: 0, optionId: 0 },
        { sensorIndex: 0, optionId: 0 },
      ],
    },
    { playback: { path: "relative" } },
    {
      playback: input.playback,
      recording: {
        directory: tmpdir(),
        fileName: "a.bag",
        container: "ros1-bag",
      },
    },
    {
      playback: input.playback,
      writableOptions: [{ sensorIndex: 0, optionId: 0 }],
    },
    {
      recording: {
        directory: tmpdir(),
        fileName: "../outside.bag",
        container: "ros1-bag",
      },
    },
    { sensorIndex: 0 },
  ])
    assert.throws(
      () => createRealSense(options("invalid", extra)),
      code("input"),
    );
  assert.throws(() => createRealSense(input), code("input"));
  const c = createRealSense(
    options("bad-control", {
      writableOptions: [{ sensorIndex: 0, optionId: 0 }],
    }),
  );
  await c.ready;
  await assert.rejects(c.setOption(bad), code("input"));
  assert.equal(called, false);
  assert.equal(c.closed, false);
  await c.close();
});

test("hung recording startup retains an unpublished file after forced exit;failed ready never publishes", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hc-rs-forced-"));
  try {
    const c = createRealSense(
      options("hang", {
        timeoutMs: 300,
        closeTimeoutMs: 100,
        recording: { directory, fileName: "hung.bag", container: "ros1-bag" },
      }),
    );
    await assert.rejects(c.ready, code("deadline"));
    const r = await c.close();
    assert.equal(r.forced, true);
    assert.equal(r.recording.status, "unpublished");
    assert.equal(r.recording.reason, "unclean-close");
    await assert.rejects(readFile(join(directory, "hung.bag")), {
      code: "ENOENT",
    });
    assert.ok((await readFile(r.recording.stagingPath)).length > 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
