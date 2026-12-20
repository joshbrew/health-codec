import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openLabChart, labChartDevice } from "../src/powerlab.mjs";
import { createHealthApi } from "health-codec/api";
import { options, fixtureArgs } from "./labchart-test-runtime.mjs";
const code = (expected) => (e) => e.code === expected;
test("actual isolated Python STA uses native method index conventions,preserves numeric arrays and finite cursor end", async () => {
  const c = await openLabChart(options());
  try {
    assert.equal(c.descriptor.snapshotTicks, 6);
    assert.equal(await c.getRecordLength(1), 6);
    assert.equal(await c.getRecordSecsPerTick(0), 0.001);
    const native = await c.getChannelData({
      channelNumber: 2,
      recordNumber: 1,
      startTick: 2,
      tickCount: 2,
    });
    assert.deepEqual(native.result, [202, 203]);
    assert.equal(native.request.dataType, 0);
    const a = await c.read(),
      b = await c.read();
    assert(a.channels[0].values instanceof Float64Array);
    assert(Object.is(a.channels[0].values[0], -0));
    assert(Number.isNaN(a.channels[0].values[1]));
    assert.equal(a.channels[0].values[2], Infinity);
    assert.deepEqual([...a.channels[1].values], [201, 202, 203, 204]);
    assert.equal(a.startTick, 1);
    assert.equal(b.startTick, 5);
    assert.equal(b.tickCount, 2);
    assert(b.done);
    await assert.rejects(c.read(), code("closed"));
    assert(c.closed);
  } finally {
    const closed = await c.close();
    assert(closed.processExited);
    assert.equal(closed.applicationClosed, false);
    assert.equal(closed.acquisitionStopped, false);
    assert.equal(c.stats().stderrBytes, 0);
  }
});
test("short native returns remain distinct from the requested tick range", async () => {
  const c = await openLabChart(options("short-return"));
  try {
    const r = await c.read();
    assert.equal(r.tickCount, 4);
    assert.equal(r.channels[0].values.length, 3);
    assert.equal(r.channels[0].raw.request.tickCount, 4);
    assert.equal((await c.read()).startTick, 5);
  } finally {
    await c.close();
  }
});
test("follow-record returns idle null after available data without inferring source end", async () => {
  const c = await openLabChart(options("live", { mode: "follow-record" }));
  try {
    await c.read();
    await c.read();
    assert.equal(await c.read(), null);
    assert(!c.closed);
    assert.equal((await c.inspect()).IsSampling, true);
  } finally {
    await c.close();
  }
});
test("all seven public callbacks retain native args and subscription closes without changing source state", async () => {
  const dir = await mkdtemp(join(tmpdir(), "labchart-events-")),
    log = join(dir, "calls.json"),
    c = await openLabChart(
      options("normal", {
        events: true,
        pythonArgs: fixtureArgs("normal", log),
      }),
    );
  try {
    let r;
    for (let i = 0; i < 20; i++) {
      r = await c.getEvents();
      if (r.events.length) break;
      await new Promise((r) => setTimeout(r, 10));
    }
    assert.equal(r.events.length, 7);
    assert.deepEqual(r.events[3].args, ["fixture note", 0, 0, 3]);
    assert.deepEqual(
      r.events.map((e) => e.sequence),
      [1, 2, 3, 4, 5, 6, 7],
    );
    assert.equal((await c.getEvents()).events.length, 0);
  } finally {
    const report = await c.close();
    assert(report.eventSinkClosed);
  }
  const calls = JSON.parse(await readFile(log, "utf8"));
  assert(calls.includes("STA-initialize"));
  assert(calls.includes("STA-release"));
  assert(calls.includes("event-sink-close"));
  assert(!calls.some((n) => n.startsWith("FORBIDDEN:")));
});
test("unsolicited callback overflow fails closed with the original capacity code", async () => {
  const c = await openLabChart(
    options("event-overflow", { events: true, maxBufferedEvents: 8 }),
  );
  try {
    const end = performance.now() + 2000;
    while (!c.closed && performance.now() < end)
      await new Promise((r) => setTimeout(r, 10));
    assert(c.closed);
    assert.equal(c.lastFailure.code, "capacity");
  } finally {
    await c.close();
  }
});
test("document replacement,record truncation and unsupported numeric variants fail closed", async () => {
  for (const [mode, expected] of [
    ["rename", "ownership"],
    ["shrink", "format"],
    ["bad-scalar", "format"],
  ]) {
    const c = await openLabChart(options(mode));
    try {
      await assert.rejects(c.read(), code(expected));
      assert(c.closed);
    } finally {
      await c.close();
    }
  }
});
test("COM error details remain sanitized while native HRESULT survives", async () => {
  const c = await openLabChart(options("private-error"));
  try {
    await assert.rejects(
      c.read(),
      (e) =>
        e.code === "backend" &&
        e.hresult === -2147467259 &&
        !e.message.includes("private"),
    );
    assert.equal(c.lastFailure.hresult, -2147467259);
    assert.equal((await c.close()).failure.hresult, -2147467259);
  } finally {
    await c.close();
  }
});
test("concurrent native calls fail busy;invalid arguments do not dispatch", async () => {
  const c = await openLabChart(options());
  try {
    const p = c.inspect();
    await assert.rejects(c.read(), code("busy"));
    await p;
    const calls = c.stats().calls;
    await assert.rejects(c.getRecordLength(0), code("input"));
    assert.equal(c.stats().calls, calls);
    assert(!c.closed);
  } finally {
    await c.close();
  }
});
test("document leases release only after helper exit and can then be reopened", async () => {
  const a = await openLabChart(options());
  await assert.rejects(openLabChart(options()), code("ownership"));
  await a.close();
  const b = await openLabChart(options());
  await b.close();
});
test("aborting a blocked COM call terminates only the owned helper with an explicit close report", async () => {
  const signal = new AbortController(),
    c = await openLabChart(
      options("hang", { signal: signal.signal, closeTimeoutMs: 30 }),
    );
  const read = c.read();
  setTimeout(() => signal.abort(), 40);
  await assert.rejects(read, code("aborted"));
  const report = await c.close();
  assert(report.forced);
  assert.equal(report.applicationClosed, false);
  assert.equal(report.acquisitionStopped, false);
  const end = performance.now() + 2000;
  while (!c.stats().processExited && performance.now() < end)
    await new Promise((r) => setTimeout(r, 10));
  assert(c.stats().processExited);
});
test("trusted common factory pins document/channels and exposes typed grouped waveform plus canonical comments", async () => {
  const b = createHealthApi({
    b: labChartDevice(
      {
        ppg: [{ channelNumber: 1, unit: "host-unit" }],
        emg: [{ channelNumber: 2 }],
      },
      options("normal", { events: true }),
    ),
  }).device("b");
  try {
    await b.start({ documentFullName: "C:\\untrusted.adicht", channels: [99] });
    const p = await b.getPpg();
    assert.equal(p.status, "ok");
    assert.equal(p.data.ppg.valueGrid, "native-COM-return-order");
    assert.equal(p.data.ppg.acquisitionTime, "not-provided");
    assert.equal(p.data.ppg.channels[0].unit, "host-unit");
    assert.equal(p.raw.channels.length, 2);
    const events = await b.getEvents();
    assert.equal(events.status, "ok");
    assert.equal(events.data.events.data.events.length, 1);
    assert.equal(events.raw.events.length, 7);
    assert.equal(events.data.events.data.events[0].clock.value, 3);
  } finally {
    await b.disconnect();
  }
});
test("invalid native setup is rejected before attachment or source lease acquisition", async () => {
  for (const change of [
    { documentFullName: "relative.adicht" },
    { pythonExecutable: "python" },
    { channels: [1, 1] },
    { recordNumber: 0 },
    { ticksPerRead: 4096, channels: [1, 2], maxValues: 4096 },
    { events: "yes" },
    { pythonArgs: [null] },
  ])
    await assert.rejects(
      openLabChart(options("normal", change)),
      code("input"),
    );
  const c = await openLabChart(options());
  await c.close();
});
test("wrong document,unsupported pywin32 version and missing interpreter fail through explicit gates", async () => {
  for (const [o, expected] of [
    [options("normal", { documentFullName: "C:\\other.adicht" }), "ownership"],
    [options("old-version"), "backend-version"],
    [
      options("normal", {
        pythonExecutable: "C:/not-installed/labchart-python.exe",
      }),
      "backend-missing",
    ],
  ])
    await assert.rejects(openLabChart(o), code(expected));
});
test("default bridge has no event subscription,background data calls or buffered-stdin shutdown diagnostics", async () => {
  const dir = await mkdtemp(join(tmpdir(), "labchart-idle-")),
    log = join(dir, "calls.json"),
    c = await openLabChart(
      options("normal", { pythonArgs: fixtureArgs("normal", log) }),
    );
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(c.stats().calls, 1);
  assert.equal((await c.getEvents()).enabled, false);
  await c.close();
  assert.equal(c.stats().stderrBytes, 0);
  const calls = JSON.parse(await readFile(log, "utf8"));
  assert(!calls.includes("GetChannelData"));
  assert(!calls.includes("WithEvents"));
  assert(!calls.includes("PumpWaitingMessages"));
  assert(!calls.some((c) => c.startsWith("FORBIDDEN:")));
});
test("whole-call timeout bounds a blocked COM read without stopping the external application", async () => {
  const c = await openLabChart(
    options("hang", { timeoutMs: 1200, closeTimeoutMs: 30 }),
  );
  await assert.rejects(c.read(), code("deadline"));
  const report = await c.close();
  assert(report.forced);
  assert.equal(report.applicationClosed, false);
  const end = performance.now() + 2000;
  while (!c.stats().processExited && performance.now() < end)
    await new Promise((r) => setTimeout(r, 10));
  assert(c.stats().processExited);
});
