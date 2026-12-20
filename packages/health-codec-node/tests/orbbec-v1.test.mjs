import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, basename, resolve } from "node:path";
import {
  createOrbbec,
  orbbecDevice,
  findOrbbecDevices,
  inspectOrbbec,
} from "health-codec-node/orbbec";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
const runtime = {
  sdk: "v1",
  binding: { path: join(tmpdir(), "pyorbbecsdk.pyd"), sha256: "0".repeat(64) },
  pythonExecutable: pythonPath,
  bridgePath: fileURLToPath(new URL("./orbbec_v1_fixture.py", import.meta.url)),
  timeoutMs: 3000,
  closeTimeoutMs: 800,
};
const source = {
  targetUserId: "owner",
  deviceId: "legacy",
  connectionId: "legacy-test",
  transport: "native",
};
const streams = [
  {
    sensorIndex: 0,
    stream: "depth",
    format: "Y16",
    width: 2,
    height: 2,
    fps: 30,
  },
  {
    sensorIndex: 1,
    stream: "accel",
    format: "ACCEL",
    sampleRate: 1,
    fullScaleRange: 1,
  },
];
const options = (mode = "normal", extra = {}) => ({
  ...runtime,
  source,
  streams,
  serial: "FIX-" + mode,
  metadata: [0, 1],
  rawMetadata: true,
  ...extra,
});
const code = (c) => (e) => e.code === c;
test("legacy unopened discovery retains missing fields as null;inspection opens only selected identity with v1 argument shape", async () => {
  const found = await findOrbbecDevices(runtime);
  assert.equal(found.sdk, "v1");
  assert.equal(found.wrapperVersion, null);
  assert.equal(found.sdkVersion, "1.10.16");
  assert.equal(found.devices[0].name, null);
  assert.equal(found.devices[0].connectionType, null);
  assert.equal(found.close.forced, false);
  const page = await inspectOrbbec({ ...runtime, serial: "FIX-inspect" });
  assert.equal(page.device.name, "original simulated camera");
  assert.equal(page.total, 2);
  assert.equal(page.profiles[0].selection.format, "Y16");
  assert.equal(page.profiles[1].selection, null);
  assert.equal(page.close.callbacksReleased, true);
  await assert.rejects(
    inspectOrbbec({ ...runtime, serial: "FIX-wrong-opened" }),
    code("ownership"),
  );
});
test("legacy raw bytes/uint64 microsecond clocks/metadata and selected callback association survive without missing v2 getters", async () => {
  const c = createOrbbec(
    options("normal", {
      streams: [
        ...streams,
        {
          sensorIndex: 2,
          stream: "infrared",
          format: "Y16",
          width: 2,
          height: 2,
          fps: 30,
        },
      ],
    }),
  );
  try {
    await c.ready;
    const m = c.metadata();
    assert.equal(m.sdk, "v1");
    assert.equal(m.wrapperVersion, null);
    assert.equal(m.profiles[0].video.distortion.model, null);
    assert.equal(m.profiles[0].video.distortion.k2, 0.125);
    assert.equal(Object.is(m.profiles[0].video.distortion.k1, -0), true);
    assert.equal(m.profiles[1].motion.gravity[2], 1);
    assert.ok(m.extrinsics.every((x) => x.value === null));
    const b = await c.read();
    const frame = b.records.find((x) => x.kind === "video");
    assert.equal(frame.pixelType, null);
    assert.equal(frame.strideBytes, null);
    assert.equal(frame.depthScaleMm, 0.1);
    assert.equal(frame.deviceTimestampUs, 9223372036854775810n);
    assert.equal(frame.metadata[0].value, -9223372036854775808n);
    assert.deepEqual(
      [...frame.bytes],
      [0, 1, 2, 3, 250, 251, 4, 5, 6, 7, 252, 253],
    );
    assert.deepEqual([...frame.rawMetadata], [255, 0, 1, 2]);
    const ir = b.records.find((x) => x.stream === "infrared");
    assert.equal(ir.dataSource.name, "1");
    assert.equal(ir.dataSource.id, 1);
    const motion = b.records.find((x) => x.kind === "motion");
    assert.equal(motion.unit, "sdk-native");
    assert.equal(Object.is(motion.xyz[0], -0), true);
    assert.equal(Number.isNaN(motion.xyz[1]), true);
  } finally {
    const closed = await c.close();
    assert.equal(closed.forced, false);
    assert.equal(closed.callbacksReleased, true);
  }
});
test("legacy direct IPv4 route and scalar permissions/grants work;unregistered bool range stays null", async () => {
  const c = createOrbbec(
    options("network", {
      network: { address: "192.0.2.40", port: 8090 },
      writableProperties: [
        { propertyId: 10, kind: "bool" },
        { propertyId: 11, kind: "int" },
        { propertyId: 12, kind: "float" },
      ],
    }),
  );
  try {
    await c.ready;
    assert.equal(
      (await c.listProperties({ offset: 0, limit: 10 })).properties[4].kind,
      null,
    );
    assert.equal((await c.getProperty({ propertyId: 10 })).range, null);
    const bool = await c.setProperty({
      propertyId: 10,
      kind: "bool",
      value: true,
    });
    assert.equal(bool.value, true);
    assert.equal(bool.range, null);
    const number = await c.setProperty({
      propertyId: 11,
      kind: "int",
      value: 23,
    });
    assert.equal(number.range.current, 23);
    const actual = await c.setProperty({
      propertyId: 12,
      kind: "float",
      value: 1.23,
    });
    assert.equal(actual.value, 1.2);
    await assert.rejects(
      c.setProperty({ propertyId: 13, kind: "int", value: 2 }),
      code("ownership"),
    );
    await assert.rejects(c.recordingPause(), code("unsupported"));
    await assert.rejects(c.playbackStatus(), code("unsupported"));
    assert.equal(c.closed, false);
  } finally {
    await c.close();
  }
});
test("legacy common imaging/motion/events/profile and canonical native tools retain one mixed cursor and source owner", async () => {
  const d = createHealthApi({ legacy: orbbecDevice(options("common")) }).device(
    "legacy",
  );
  try {
    await d.start({});
    assert.equal((await d.getProfile()).data.profile.wrapperVersion, null);
    const r = await d.getImaging();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.source.targetUserId, "owner");
    assert.equal(
      r.data.imaging.records[0].bytes,
      r.raw.records.find((x) => x.kind === "video").bytes,
    );
    assert.equal(
      await d.api
        .connection()
        .getDeviceState()
        .then((x) => x.state),
      9223372036854775809n,
    );
  } finally {
    await d.disconnect();
  }
});
test("legacy queue/frame errors,duplicate selection,partial start and failed stop are explicit", async () => {
  for (const [mode, extra, error] of [
    ["normal", { maxBufferedRecords: 1 }, "capacity"],
    ["wrong-frame", {}, "ownership"],
    ["normal", { maxFrameBytes: 8 }, "capacity"],
  ]) {
    const c = createOrbbec(options(mode, extra));
    try {
      await assert.rejects(async () => {
        await c.ready;
        await c.read();
      }, code(error));
    } finally {
      await c.close();
    }
  }
  for (const mode of ["duplicate", "start-fail", "wrong-family"]) {
    const c = createOrbbec(options(mode));
    try {
      await assert.rejects(
        c.ready,
        code(
          mode === "start-fail"
            ? "device"
            : mode === "wrong-family"
              ? "backend-version"
              : "ownership",
        ),
      );
    } finally {
      await c.close();
    }
  }
  const c = createOrbbec(options("stop-fail"));
  await c.ready;
  const close = await c.close();
  assert.equal(close.forced, true);
  assert.equal(close.sensorsStopped, false);
  assert.equal(close.processExited, true);
});
test("legacy removal rejects stale queued frames and process-exit lease excludes mixed v1/v2 serial owners", async () => {
  const c = createOrbbec(options("removed"));
  try {
    await c.ready;
    const { binding, ...liveV2 } = options("removed");
    await assert.rejects(
      inspectOrbbec({ ...runtime, serial: "FIX-removed" }),
      code("ownership"),
    );

    assert.throws(
      () => createOrbbec({ ...liveV2, sdk: "v2" }),
      code("ownership"),
    );
    assert.throws(
      () => createOrbbec({ ...runtime, ...options("removed") }),
      code("ownership"),
    );
    await new Promise((r) => setTimeout(r, 250));
    await assert.rejects(c.read(), code("device"));
  } finally {
    await c.close();
  }
});
test("legacy mode/binary setup rejects hidden or incompatible inputs before getters/native launch", () => {
  let touched = false;
  const binding = { path: runtime.binding.path };
  Object.defineProperty(binding, "sha256", {
    enumerable: true,
    get() {
      touched = true;
      return "0".repeat(64);
    },
  });
  for (const extra of [
    { binding },
    { binding: { ...runtime.binding, sha256: "bad" } },
    { binding: { ...runtime.binding, path: "relative.pyd" } },
    { recording: { directory: tmpdir(), fileName: "bad.bag" } },
    { playback: { path: join(tmpdir(), "bad.bag") } },
  ])
    assert.throws(() => orbbecDevice(options("invalid", extra)), code("input"));
  assert.equal(touched, false);
  assert.doesNotThrow(() => orbbecDevice(options("inert")));
});
test("legacy compiled extension hash is checked before import or any SDK context is constructed", async () => {
  const dir = await mkdtemp(join(tmpdir(), "health-orbbec-v1-"));
  try {
    const path = join(
      dir,
      process.platform === "win32" ? "pyorbbecsdk.pyd" : "pyorbbecsdk.so",
    );
    await writeFile(
      path,
      "not an extension;hash rejection must happen before importing this",
    );
    const c = createOrbbec(
      options("loader-probe", { binding: { path, sha256: "0".repeat(64) } }),
    );
    try {
      await assert.rejects(c.ready, code("ownership"));
    } finally {
      const close = await c.close();
      assert.equal(close.processExited, true);
    }
  } finally {
    assert.equal(dirname(resolve(dir)), resolve(tmpdir()));
    assert.ok(basename(dir).startsWith("health-orbbec-v1-"));
    await rm(dir, { recursive: true, force: true });
  }
});
