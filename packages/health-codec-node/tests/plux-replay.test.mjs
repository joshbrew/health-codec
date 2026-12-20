import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import {
  connectPlux,
  pluxAcquisition,
  pluxDevice,
  pluxEvents,
  PluxError,
} from "../src/plux.mjs";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
import { spawn } from "node:child_process";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
const modulePath = fileURLToPath(
  new URL("./fixtures/plux.py", import.meta.url),
);
const source = {
  targetUserId: "u",
  connectionId: "stored-fixture",
  deviceId: "plux",
  transport: "native",
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const code = (c) => (e) => e instanceof PluxError && e.code === c;
const options = (suffix = "80", extra = {}) => ({
  pythonPath,
  modulePath,
  path: "BTH00:11:22:77:00:" + suffix,
  deviceClass: "MemoryDev",
  timeoutMs: 2000,
  closeTimeoutMs: 1000,
  ...extra,
});
async function open(t, suffix = "80", extra = {}) {
  const c = await connectPlux(options(suffix, extra));
  t.after(() => c.close());
  return { c, session: (await c.getSessions())[0] };
}

test("one SDK replay delivers finite typed batches,exact source headers and separate historical/live events", async (t) => {
  const { c, session } = await open(t);
  assert.equal(session.nFrames, 17);
  const ready = await c.startReplay(session);
  assert.equal(ready.session.sources[1].sensor.uid, "synthetic-sensor");
  assert.equal(ready.initialFrame, 0n);
  const frames = [],
    events = [],
    live = [];
  let last;
  do {
    last = await c.read({ maxFrames: 3 });
    assert.equal(last.clock, "stored-session-frame-sequence-no-utc");
    assert.ok(last.samples instanceof Uint16Array);
    assert.ok(last.sequences instanceof BigUint64Array);
    assert.equal(last.active, false);
    assert.equal(last.replay.startTime.utcOffsetSeconds, null);
    assert.equal(last.replay.cancelled, false);
    assert.equal(last.discontinuities.length, 0);
    frames.push(...last.sequences);
    events.push(...last.events);
    live.push(...last.liveEvents);
  } while (!last.replay.ended);
  assert.deepEqual(
    frames,
    Array.from({ length: 17 }, (_, i) => BigInt(i)),
  );
  assert.equal(events.length, 17);
  assert.equal(live[0].nativeType, "CalibrationData");
  assert.equal(
    events.some((e) => e.nativeType === "CalibrationData"),
    false,
  );
  const properties = await c.getProperties();
  assert.equal(properties.replayCalls, 1);
  assert.equal(properties.replayedFrames, 17);
  assert.equal((await c.read()).frameCount, 0);
  const report = await c.close();
  assert.equal(report.replayReturned, true);
  assert.equal(report.replayCancelled, false);
  assert.equal(report.stopReturned, false);
  assert.equal(report.internalRecordingStopped, false);
});

test("credit wait has no producer prefetch or operation deadline;stop exits callback before SDK controls", async (t) => {
  const { c, session } = await open(t, "80", {
    maxBufferedFrames: 2,
    timeoutMs: 600,
  });
  await c.startReplay(session);
  const first = await c.read();
  assert.deepEqual([...first.sequences], [0n, 1n]);
  await wait(750);
  await assert.rejects(c.getBattery(), code("busy"));
  await assert.rejects(c.getProperties(), code("busy"));
  const stopped = await c.stop();
  assert.equal(stopped.replayCancelled, true);
  assert.equal(stopped.stopReturned, false);
  const p = await c.getProperties();
  assert.equal(p.replayCalls, 1);
  assert.equal(p.replayedFrames, 2);
  const final = await c.read();
  assert.equal(final.replay.ended, true);
  assert.equal(final.replay.cancelled, true);
  assert.equal(final.frameCount, 0);
});

test("close while replay is paused cancels on the owner thread and releases the selected lease", async (t) => {
  const { c, session } = await open(t, "80", { maxBufferedFrames: 2 });
  await c.startReplay(session);
  await c.read();
  const report = await c.close();
  assert.equal(report.forced, false);
  assert.equal(report.replayReturned, true);
  assert.equal(report.replayCancelled, true);
  assert.equal(report.closeReturned, true);
  const again = await connectPlux(options());
  await again.close();
});

test("event pressure flushes bounded batches without restarting,losing markers or overwriting samples", async (t) => {
  const { c, session } = await open(t, "81", {
    maxBufferedEvents: 2,
    maxBufferedFrames: 2,
  });
  await c.startReplay(session);
  let frames = [],
    events = [],
    live = 0,
    reads = 0,
    last;
  do {
    last = await c.read();
    assert.ok(last.events.length + last.liveEvents.length <= 2);
    assert.ok(last.frameCount <= 2);
    frames.push(...last.sequences);
    events.push(...last.events);
    live += last.liveEvents.length;
    assert.ok(++reads < 100);
  } while (!last.replay.ended);
  assert.deepEqual(
    frames,
    Array.from({ length: 17 }, (_, i) => BigInt(i)),
  );
  assert.equal(events.length, 119);
  assert.equal(live, 1);
  assert.equal((await c.getProperties()).replayCalls, 1);
});

test("zero-frame recordings retain final native events and report EOF without inventing samples", async (t) => {
  for (const mode of ["83", "88"]) {
    const { c, session } = await open(t, mode);
    await c.startReplay(session);
    const b = await c.read();
    assert.equal(b.replay.ended, true);
    assert.equal(b.frameCount, 0);
    assert.equal(b.events.length, mode === "83" ? 2 : 0);
    assert.equal(b.replay.cancelled, false);
    assert.equal((await c.stop()).replayCancelled, false);
    await c.close();
  }
});

test("native initial frame is explicit and another replay starts only after the first ends", async (t) => {
  const { c, session } = await open(t);
  await c.startReplay(session, { initialFrame: 7n });
  await assert.rejects(c.startReplay(session), code("busy"));
  const b = await c.read();
  assert.deepEqual(
    [...b.sequences],
    Array.from({ length: 10 }, (_, i) => BigInt(i + 7)),
  );
  assert.equal(b.replay.ended, true);
  assert.equal(b.replay.initialFrame, 7n);
  await c.startReplay(session, { initialFrame: 17 });
  assert.equal((await c.read()).frameCount, 0);
  assert.equal((await c.getProperties()).replayCalls, 2);
});

test("ambiguous or changed stored headers reject without starting replay or closing a healthy connection", async (t) => {
  for (const mode of ["86", "87"]) {
    const { c, session } = await open(t, mode);
    await assert.rejects(c.startReplay(session), code("ownership"));
    assert.equal(await c.getBattery(), -1);
    assert.equal((await c.getProperties()).replayCalls, 0);
    assert.equal(c.closed, false);
    await c.close();
  }
});

test("replay never auto-stops live acquisition or discards an undrained native ring", async (t) => {
  const { c, session } = await open(t);
  await c.start({ baseFreq: 1000, sources: [{ port: 3 }] });
  await wait(15);
  await assert.rejects(c.startReplay(session), code("busy"));
  await c.stop();
  await assert.rejects(c.startReplay(session), code("busy"));
  await c.read({ maxFrames: 4096 });
  await c.startReplay(session);
  await assert.rejects(
    c.start({ baseFreq: 1000, sources: [{ port: 3 }] }),
    code("busy"),
  );
  const stopped = await c.stop();
  assert.equal(stopped.replayCancelled, true);
  assert.equal((await c.getProperties()).replayCalls, 0);
});

test("abort fences a blocked native replay and quarantines uncertain selected ownership", async (t) => {
  const abort = new AbortController(),
    { c, session } = await open(t, "82", {
      signal: abort.signal,
      closeTimeoutMs: 100,
    });
  await c.startReplay(session);
  const reading = c.read();
  setTimeout(() => abort.abort(), 25);
  await assert.rejects(reading, code("aborted"));
  assert.equal((await c.close()).forced, true);
  await assert.rejects(connectPlux(options("82")), code("ownership"));
});

test("per-read deadline also fences a quiet or hung replay", async (t) => {
  const { c, session } = await open(t, "82", {
    path: "BTH00:11:22:77:01:82",
    timeoutMs: 600,
    closeTimeoutMs: 100,
  });
  await c.startReplay(session);
  await assert.rejects(c.read(), code("deadline"));
  assert.equal((await c.close()).replayReturned, false);
});

test("malformed stored frames and unexpected live frames fault instead of being relabeled as replay", async (t) => {
  for (const mode of ["84", "85"]) {
    const { c, session } = await open(t, mode);
    await c.startReplay(session);
    await assert.rejects(c.read(), code("schema"));
    assert.equal(c.closed, true);
    await c.close();
  }
});

test("a current native disconnect is terminal and is distinct from a historical marker", async (t) => {
  const { c, session } = await open(t, "89");
  await c.startReplay(session);
  await assert.rejects(c.read(), code("disconnected"));
  assert.equal((await c.close()).replayReturned, false);
});

test("common replay streams retain freshness and native metadata and finish without polling past EOF", async (t) => {
  const { c, session } = await open(t);
  await c.close();
  const definition = pluxDevice(
    { ecg: [{ port: 3, channel: 0 }], events: true },
    { ...options("80", { maxBufferedFrames: 4 }), source, replay: { session } },
  );
  session.sources[0].port = 8; // Construction snapshots the selected header and mapping.
  const d = createHealthApi({ stored: definition }).device("stored");
  await d.start({});
  try {
    const described = await d.command("describe");
    assert.equal(described.data.sensorOrigin, "stored-session");
    assert.equal(described.data.sensors.get(3).clas, 9);
    const frames = [],
      fresh = [];
    let batches = 0;
    for await (const r of d.stream("ecg")) {
      frames.push(...r.raw.sequences);
      fresh.push(...r.data.ecg.channels[0].updated);
      batches++;
      assert.equal(r.raw.replay.startTime.microsecond, 123456);
    }
    assert.deepEqual(
      frames,
      Array.from({ length: 17 }, (_, i) => BigInt(i)),
    );
    assert.deepEqual(
      fresh,
      Array.from({ length: 17 }, (_, i) => (i % 2 === 0 ? 1 : 0)),
    );
    assert.equal(batches, 5);
    const eof = await d.getEcg();
    assert.equal(eof.raw.replay.ended, true);
    assert.equal(eof.data.ecg.channels[0].values.length, 0);
    assert.equal(d.api.stats().ignored, 0);
    assert.equal((await d.api.connection().getProperties()).replayCalls, 1);
  } finally {
    await d.disconnect();
  }
  assert.equal(d.api.lastCloseResult.replayReturned, true);
});

test("returning a common stream releases its consumer lease;the next getter resumes the same credited replay", async (t) => {
  const { c, session } = await open(t);
  await c.close();
  const d = createHealthApi({
    s: pluxDevice(
      { ecg: [{ port: 3, channel: 0 }] },
      {
        ...options("80", { maxBufferedFrames: 2 }),
        source,
        replay: { session },
      },
    ),
  }).device("s");
  await d.start({});
  try {
    for await (const r of d.stream("ecg")) {
      assert.deepEqual([...r.raw.sequences], [0n, 1n]);
      break;
    }
    assert.deepEqual([...(await d.getEcg()).raw.sequences], [2n, 3n]);
  } finally {
    await d.disconnect();
  }
  assert.equal(d.api.lastCloseResult.forced, false);
  assert.equal(d.api.lastCloseResult.replayCancelled, true);
});

test("replay selectors and mutually exclusive live/replay setups fail explicitly", async (t) => {
  const { c, session } = await open(t);
  for (const initialFrame of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, 1n << 64n])
    await assert.rejects(
      c.startReplay(session, { initialFrame }),
      code("input"),
    );
  await assert.rejects(
    c.startReplay({ ...session, startTime: { ...session.startTime, day: 0 } }),
    code("input"),
  );
  await assert.rejects(
    c.startReplay({ ...session, nFrames: 16 }),
    code("ownership"),
  );
  assert.throws(
    () =>
      pluxDevice(
        { ecg: [{ port: 3, channel: 0 }] },
        {
          ...options(),
          source,
          replay: { session },
          acquisition: { baseFreq: 1000, sources: [{ port: 3 }] },
        },
      ),
    code("input"),
  );
  const signals = await connectPlux(
    options("80", { path: "BTH00:11:22:77:02:80", deviceClass: "SignalsDev" }),
  );
  try {
    await assert.rejects(signals.startReplay(session), code("unsupported"));
  } finally {
    await signals.close();
  }
});

test("stored event clocks occupy a separate session namespace from live clocks", async (t) => {
  const { c, session } = await open(t);
  await c.startReplay(session);
  const b = await c.read();
  const stored = pluxEvents(b, source),
    live = pluxEvents({ ...b, replay: undefined }, source);
  assert.notEqual(
    stored.data.events[0].clock.clockId,
    live.data.events[0].clock.clockId,
  );
  assert.equal(stored.done, true);
  assert.equal(stored.raw, b.events);
});

test("forced close reports uncertainty if the SDK fails to return after callback cancellation", async (t) => {
  const { c, session } = await open(t, "8b", {
    maxBufferedFrames: 2,
    closeTimeoutMs: 100,
  });
  await c.startReplay(session);
  await c.read();
  const report = await c.close();
  assert.equal(report.forced, true);
  assert.equal(report.replayReturned, false);
  assert.equal(report.closeReturned, false);
  await assert.rejects(connectPlux(options("8b")), code("ownership"));
});

test("native event snapshots share one byte budget across a batch", async (t) => {
  const { c, session } = await open(t, "8c", { maxWireBytes: 8192 });
  await c.startReplay(session);
  await assert.rejects(c.read(), code("capacity"));
  assert.equal(c.closed, true);
});

test("unexpected pipe EOF cancels a paused replay and exits after native cleanup", async (t) => {
  const child = spawn(
    pythonPath,
    [
      "-I",
      "-B",
      "-u",
      fileURLToPath(
        new URL("../src/integrations/plux/bridge.py", import.meta.url),
      ),
    ],
    { windowsHide: true, stdio: ["pipe", "pipe", "ignore"] },
  );
  const exited = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code, signal) => resolve({ code, signal }));
  });
  const timer = setTimeout(() => child.kill("SIGKILL"), 5000);
  t.after(() => {
    clearTimeout(timer);
    if (child.exitCode === null) child.kill("SIGKILL");
  });
  child.stdin.on("error", () => {});
  async function* frames() {
    let pending = Buffer.alloc(0);
    for await (const chunk of child.stdout) {
      pending = Buffer.concat([pending, chunk]);
      while (
        pending.length >= 4 &&
        pending.length >= 4 + pending.readUInt32LE()
      ) {
        const length = pending.readUInt32LE();
        yield decodeHealthWire(pending.subarray(4, 4 + length));
        pending = pending.subarray(4 + length);
      }
    }
  }
  const messages = frames(),
    send = (value) => {
      const bytes = encodeHealthWire(value),
        head = Buffer.alloc(4);
      head.writeUInt32LE(bytes.length);
      child.stdin.write(Buffer.concat([head, bytes]));
    };
  send({
    modulePath,
    path: options().path,
    deviceClass: "MemoryDev",
    expectedSdkVersion: "1.10",
    maxBufferedFrames: 2,
    maxBufferedEvents: 256,
    maxWireBytes: 8388608,
    receiveTimeoutMs: 10,
  });
  assert.equal((await messages.next()).value.type, "ready");
  send({ id: 1, operation: "getSessions" });
  const session = (await messages.next()).value.value[0],
    acquisition = pluxAcquisition(session);
  send({
    id: 2,
    operation: "startReplay",
    session: {
      startTime: session.startTime,
      nFrames: session.nFrames,
      baseFreq: session.baseFreq,
      sources: acquisition.sources,
    },
    initialFrame: 0,
    columns: acquisition.columns,
  });
  assert.equal((await messages.next()).value.value.prepared, true);
  send({ id: 3, operation: "takeReplay", maxFrames: 2 });
  assert.equal((await messages.next()).value.value.frameCount, 2);
  child.stdin.end();
  const result = await exited;
  assert.equal(result.code, 0);
  assert.equal(result.signal, null);
});
