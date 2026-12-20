import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { openWireProcess } from "../src/transports/process/wire-process.mjs";
import { TobiiProError } from "health-codec/local/tobii-pro";
const open = (mode) =>
  openWireProcess({
    executable: process.execPath,
    args: [
      fileURLToPath(
        new URL("./fixtures/wire-process-child.mjs", import.meta.url),
      ),
      mode,
    ],
    timeoutMs: 2000,
    // Only forced kill needs a tiny grace;clean Windows exit may exceed20ms under load.
    closeTimeoutMs: mode === "partial" ? 20 : 1000,
    maxBytes: 8388608,
    Error: TobiiProError,
  });
test("failed native response preserves cleanup receipt and busy/status while waiting for actual exit", async () => {
  const c = open("failed-cleanup");
  await c.request("init");
  await assert.rejects(c.request("read"), (e) => e.code === "busy");
  const r = await c.close();
  assert.equal(r.forced, false);
  assert.equal(r.handleClosed, true);
  assert.equal(r.recordingTransferStopped, true);
  assert.equal(r.standaloneRecordingStopped, false);
  assert.equal(r.processExited, true);
  assert.equal(c.stats().receiveBufferBytes, 0);
});
test("shared process clears receive allocations after acknowledged clean exit", async () => {
  const c = open("normal");
  assert.equal((await c.request("init")).ready, true);
  assert.equal((await c.request("read")).ok, true);
  const r = await c.close();
  assert.equal(r.forced, false);
  assert(r.processExited);
  assert.equal(c.stats().receiveBufferBytes, 0);
});
test("cleanup acknowledgement cannot stand in for a process exit when the child stalls", async () => {
  const c = open("failed-cleanup-hang");
  await c.request("init");
  await assert.rejects(c.request("read"), (e) => e.code === "busy");
  const r = await c.close();
  assert.equal(r.forced, true);
  assert.equal(r.handleClosed, true);
  assert.equal(c.stats().receiveBufferBytes, 0);
  const deadline = Date.now() + 3000;
  while (!c.stats().processExited && Date.now() < deadline)
    await new Promise((r) => setTimeout(r, 5));
  assert.equal(c.stats().processExited, true);
});
test("forced close releases a partial frame allocation and late child output cannot retain it", async () => {
  const c = open("partial");
  await c.request("init");
  const pending = c.request("read");
  const rejected = assert.rejects(pending, (e) => e.code === "closed");
  for (let i = 0; i < 100 && c.stats().receiveBufferBytes < 1048576; i++)
    await new Promise((r) => setTimeout(r, 5));
  assert(c.stats().receiveBufferBytes >= 1048576);
  const result = await c.close();
  await rejected;
  assert(result.forced);
  assert.equal(c.stats().receiveBufferBytes, 0);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(c.stats().receiveBufferBytes, 0);
});
test("oversized receive length fails before body allocation and settles without retained frame bytes", async () => {
  const c = open("oversize");
  await c.request("init");
  await assert.rejects(c.request("read"), (e) => e.code === "capacity");
  await c.close();
  assert.equal(c.stats().receiveBufferBytes, 0);
});
