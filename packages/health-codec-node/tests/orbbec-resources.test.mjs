import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import {
  createOrbbec,
  inspectOrbbec,
  orbbecDevice,
} from "health-codec-node/orbbec";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
const source = {
  targetUserId: "owner",
  deviceId: "synthetic",
  connectionId: "resource",
  transport: "native",
};
const profile = {
  sensorIndex: 0,
  stream: "depth",
  format: "Y16",
  width: 2,
  height: 2,
  fps: 30,
};
const frameBytes = (1920 * 2 + 64) * 1080;
const runtime = (family) => ({
  sdk: family,
  pythonExecutable: pythonPath,
  bridgePath: fileURLToPath(
    new URL("./orbbec_resources_fixture.py", import.meta.url),
  ),
  ...(family === "v1"
    ? { binding: { path: pythonPath, sha256: "0".repeat(64) } }
    : {}),
  timeoutMs: 5000,
  closeTimeoutMs: 1000,
});
const options = (family, mode, extra = {}) => ({
  ...runtime(family),
  serial: "FIX-" + mode,
  source,
  streams: [profile],
  ...extra,
});
const code = (c) => (e) => e.code === c;
async function video(c) {
  for (let i = 0; i < 3; i++) {
    const b = await c.read();
    if (b?.records.some((r) => r.kind === "video")) return b;
  }
  throw new Error("Expected demanded video");
}
test("both SDK runtime gates precede Context;wrong acquisition provenance and acknowledged nonzero helper exit stay explicit", async () => {
  for (const family of ["v1", "v2"]) {
    for (const [mode, error] of [
      ["bad-runtime", "backend-version"],
      ["bad-provenance", "ownership"],
    ]) {
      const c = createOrbbec(options(family, mode));
      try {
        await assert.rejects(c.ready, code(error));
      } finally {
        assert.equal((await c.close()).processExited, true);
      }
    }
    const c = createOrbbec(options(family, "exit-fail"));
    await c.ready;
    const closed = await c.close();
    assert.equal(closed.forced, true);
    assert.equal(closed.exitCode, 23);
    assert.equal(closed.signal, null);
    assert.equal(c.stats().receiveBufferBytes, 0);
    await assert.rejects(
      inspectOrbbec({ ...runtime(family), serial: "FIX-exit-fail" }),
      code("backend"),
    );
  }
});
test("both SDK families preserve the maximum UTF16 state event as a first record and charge the full surrogate-pair cost", async () => {
  for (const family of ["v1", "v2"]) {
    const c = createOrbbec(
      options(family, "max-state", {
        maxFrameBytes: 12,
        batchBytes: 4096,
        batchRecords: 1,
      }),
    );
    try {
      await c.ready;
      const b = await c.read();
      assert.equal(b.records.length, 1);
      assert.equal(b.records[0].kind, "state");
      assert.equal(b.records[0].message.length, 8192);
      assert.equal(b.records[0].state, 9223372036854775810n);
    } finally {
      assert.equal((await c.close()).forced, false);
    }
    const d = createOrbbec(
      options(family, "max-state", { maxBufferedBytes: 10000 }),
    );
    try {
      await assert.rejects(d.ready, code("capacity"));
    } finally {
      await d.close();
    }
  }
});
for (const family of ["v1", "v2"])
  test(`${family} full-HD callback snapshots retain padding through recycled native memory and common raw;frame/queue bounds reject overflow`, async () => {
    const streams = [{ ...profile, width: 1920, height: 1080 }];
    const d = createHealthApi({
      camera: orbbecDevice(options(family, "large-common", { streams })),
    }).device("camera");
    await d.start({});
    try {
      const r = await d.getImaging();
      assert.equal(r.status, "ok");
      const f = r.data.imaging.records[0];
      assert.equal(f.bytes.length, frameBytes);
      assert.equal(f.bytes, r.raw.records[0].bytes);
      assert.deepEqual([...f.bytes.subarray(0, 2)], [16, 32]);
      assert.deepEqual(
        [...f.bytes.subarray(3838, 3843)],
        [16, 32, 250, 250, 250],
      );
      assert.equal(f.strideBytes, null);
      assert.equal(f.deviceTimestampUs, 9223372036854775810n);
    } finally {
      await d.disconnect();
      assert.equal(d.api.lastCloseResult.forced, false);
    }
    for (const [mode, limits] of [
      ["large-frame", { maxFrameBytes: frameBytes - 1 }],
      ["large-bytes", { maxBufferedBytes: frameBytes + 1000 }],
      ["large-overflow", { maxBufferedRecords: 2 }],
    ]) {
      const c = createOrbbec(options(family, mode, { streams, ...limits }));
      try {
        await c.ready;
        await assert.rejects(video(c), code("capacity"));
      } finally {
        assert.equal((await c.close()).processExited, true);
        assert.equal(c.stats().receiveBufferBytes, 0);
      }
    }
  });
