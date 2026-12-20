import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import {
  createRealSense,
  inspectRealSense,
  realSenseDevice,
} from "health-codec-node/realsense";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
const source = {
  targetUserId: "owner",
  deviceId: "synthetic",
  connectionId: "resource",
  transport: "native",
};
const stream = {
  sensorIndex: 0,
  stream: "depth",
  index: 0,
  format: "z16",
  width: 2,
  height: 2,
  fps: 30,
};
const runtime = {
  pythonExecutable: pythonPath,
  bridgePath: fileURLToPath(new URL("./realsense_fixture.py", import.meta.url)),
  timeoutMs: 5000,
  closeTimeoutMs: 1000,
};
const options = (serial, extra = {}) => ({
  ...runtime,
  source,
  serial: "FIX-" + serial,
  streams: [stream],
  ...extra,
});
const code = (c) => (e) => e.code === c;
test("runtime incompatibility rejects before SDK context creation;error exit is explicit for acquisition and finite inspection", async () => {
  const c = createRealSense(options("bad-runtime"));
  await assert.rejects(c.ready, code("backend-version"));
  assert.equal((await c.close()).processExited, true);
  const p = createRealSense(options("bad-provenance"));
  await assert.rejects(p.ready, code("ownership"));
  await p.close();
  const d = createRealSense(options("exit-fail"));
  await d.ready;
  const r = await d.close();
  assert.equal(r.forced, true);
  assert.equal(r.exitCode, 23);
  assert.equal(r.signal, null);
  await assert.rejects(
    inspectRealSense({ ...runtime, serial: "FIX-exit-fail" }),
    code("backend"),
  );
});
test("SDK buffer recycling after callback cannot mutate the admitted byte snapshot", async () => {
  const c = createRealSense(options("recycle"));
  try {
    await c.ready;
    const b = await c.read();
    assert.deepEqual(
      b.records[0].bytes,
      Uint8Array.of(0, 1, 2, 3, 250, 251, 4, 5, 6, 7, 252, 253),
    );
  } finally {
    assert.equal((await c.close()).forced, false);
  }
});
test("maximum UTF16 notification fits the first-record allowance and its full surrogate-pair cost is charged", async () => {
  const c = createRealSense(
    options("max-note", { maxFrameBytes: 12, batchBytes: 4096 }),
  );
  try {
    await c.ready;
    await c.read();
    const b = await c.read();
    assert.equal(b.records.length, 1);
    assert.equal(b.records[0].serializedData.length, 65536);
    assert.equal(b.records[0].description.length, 8192);
  } finally {
    assert.equal((await c.close()).forced, false);
  }
  const d = createRealSense(options("max-note", { maxBufferedBytes: 100000 }));
  await assert.rejects(d.ready, code("capacity"));
  await d.close();
});
test("full-HD padded native frames share bytes with common/raw projections;max-frame and aggregate bounds fail without silent overwrite", async () => {
  const large = { ...stream, width: 1920, height: 1080 },
    size = (1920 * 2 + 64) * 1080;
  const d = createHealthApi({
    camera: realSenseDevice(options("large-common", { streams: [large] })),
  }).device("camera");
  await d.start({});
  try {
    const r = await d.getImaging();
    assert.equal(r.status, "ok");
    const f = r.data.imaging.records[0];
    assert.equal(f.bytes.length, size);
    assert.equal(f.bytes, r.raw.records[0].bytes);
    assert.deepEqual(
      [...f.bytes.subarray(3838, 3843)],
      [16, 32, 250, 250, 250],
    );
  } finally {
    await d.disconnect();
    assert.equal(d.api.lastCloseResult.forced, false);
  }
  for (const [mode, limits] of [
    ["large-frame", { maxFrameBytes: size - 1 }],
    ["large-overflow", { maxBufferedRecords: 2 }],
  ]) {
    const c = createRealSense(options(mode, { streams: [large], ...limits }));
    await c.ready;
    await assert.rejects(c.read(), code("capacity"));
    const closed = await c.close();
    assert.equal(closed.processExited, true);
    assert.equal(c.stats().receiveBufferBytes, 0);
  }
});
