import test from "node:test";
import assert from "node:assert/strict";
import {
  openDatexSession,
  openDatexFeed,
  datexDevice,
  DatexStartupError,
} from "../dist/clinical/datex.js";
import { createHealthApi, consumeHealthStream } from "../dist/api/index.js";
import {
  duplex,
  activeOptions,
  deferred,
  until,
} from "./fixtures/datex-active.mjs";
import {
  record,
  serial,
  join,
  waveform,
  physiologicalRecord,
  feedOptions,
} from "./fixtures/datex-feed.mjs";
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

test("malformed host cleanup reports cannot release a late-acquired endpoint or claim confirmed native cleanup", async () => {
  for (const malformed of [undefined, {}]) {
    const opened = deferred(),
      f = duplex([], {
        close: async (close) => {
          await close();
          return malformed;
        },
      });
    let called = false;
    const opening = openDatexSession(
        activeOptions(f, {
          timeoutMs: 20,
          closeTimeoutMs: 90,
          openPort: () => {
            called = true;
            return opened.promise;
          },
        }),
      ),
      rejected = assert.rejects(opening, (e) => e.code === "deadline");
    await until(() => called);
    await rejected;
    opened.resolve(f.port);
    await until(() => f.stats().closes === 1);
    await delay(5);
    f.reopen();
    await assert.rejects(
      openDatexFeed({ ...feedOptions, openPort: () => f.port }),
      (e) => e.code === "ownership",
    );
  }
  const f = duplex([], {
      close: async (close) => {
        await close();
        return {};
      },
    }),
    c = await openDatexSession(activeOptions(f));
  assert.equal((await c.close()).forced, true);
});

test("65537 demand reads preserve native 8-bit counter wraps, unsigned clock wraps, status and negative words without retained frame history", async () => {
  const count = 65537,
    f = duplex();
  let produced = 0,
    reads = 0;
  f.port.read = async () => {
    reads++;
    const batch = [];
    for (let j = 0; j < 16 && produced < count; j++, produced++) {
      const n = produced,
        b =
          n % 2
            ? physiologicalRecord()
            : record([
                {
                  type: 8,
                  bytes: waveform(
                    [
                      -32767, -32766, -32765, -32764, -32763, -32762, -32761,
                      32767,
                    ],
                    { status: 0xf00d, reserved: 0x7e7d },
                  ),
                },
              ]),
        v = new DataView(b.buffer);
      b[2] = n & 255;
      v.setUint32(6, (0xffff8000 + n) >>> 0, true);
      if (n % 2) v.setUint32(40, (0xffffff00 + n) >>> 0, true);
      batch.push(serial(b));
    }
    assert.ok(batch.length);
    return { bytes: join(...batch), receivedTimeMs: 100000 - reads };
  };
  const c = await openDatexSession(activeOptions(f));
  let wireBytes = 0;
  try {
    assert.equal(reads, 0);
    for (let n = 0; n < count; n++) {
      const r = await c.read(),
        h = r.frame.record.header,
        p = r.frame.record.subrecords[0];
      assert.equal(r.receivedPacketIndex, n);
      assert.equal(h.recordNumber, n & 255);
      assert.equal(h.timeSeconds, (0xffff8000 + n) >>> 0);
      assert.equal(r.receivedTimeMs, 100000 - reads);
      if (n % 2) {
        assert.equal(p.timeSeconds, (0xffffff00 + n) >>> 0);
        assert.equal(p.data.ecg.values.hr, 72);
      } else {
        assert.equal(p.samples[0], -32767);
        assert.equal(p.samples[7], 32767);
        assert.equal(p.status, 0xf00d);
        assert.equal(p.reserved, 0x7e7d);
      }
      wireBytes += r.frame.encodedByteLength;
      assert.equal(c.stats().frames, n + 1);
      assert.equal(c.stats().observedRecords, n + 1);
      assert.equal(c.stats().pendingBytes, 0);
    }
    assert.equal(reads, Math.ceil(count / 16));
    assert.equal(c.stats().serialBytes, wireBytes);
    assert.equal(f.writes.length, 2);
  } finally {
    const report = await c.close();
    assert.equal(report.forced, false);
    assert.equal(report.partialBytes, 0);
    assert.equal(report.stopWritesCompleted, 2);
  }
});
test("native discontinuities and repeated record numbers are retained, not treated as local loss or reordered", async () => {
  const values = [
      [255, 0xffffffff, 0xfffffffe],
      [0, 0, 0],
      [0, 5, 2],
      [200, 1, 0xffffffff],
    ],
    chunks = values.map(([seq, t, pt]) => {
      const b = physiologicalRecord(),
        v = new DataView(b.buffer);
      b[2] = seq;
      v.setUint32(6, t, true);
      v.setUint32(40, pt, true);
      return serial(b);
    }),
    f = duplex([join(...chunks)]),
    c = await openDatexSession(activeOptions(f));
  for (let i = 0; i < values.length; i++) {
    const r = await c.read();
    assert.deepEqual(
      [
        r.frame.record.header.recordNumber,
        r.frame.record.header.timeSeconds,
        r.frame.record.subrecords[0].timeSeconds,
      ],
      values[i],
    );
    assert.equal(r.receivedPacketIndex, i);
  }
  await c.close();
});
test("partial escape at close is counted, cleared and cannot contaminate a later clean session", async () => {
  const frame = serial(record()),
    f = duplex([join(frame, Uint8Array.of(126, 54, 0, 125))]),
    c = await openDatexSession(activeOptions(f));
  await c.read();
  const pending = c.read(),
    rejected = assert.rejects(pending, (e) => e.code === "closed");
  await until(() => f.stats().reads === 2);
  assert.equal(c.stats().pendingBytes, 2);
  const report = await c.close();
  await rejected;
  assert.equal(report.partialBytes, 2);
  assert.equal(c.stats().pendingBytes, 0);
  f.reopen();
  f.push(frame);
  const later = await openDatexFeed({ ...feedOptions, openPort: () => f.port });
  assert.equal((await later.read()).receivedPacketIndex, 0);
  await later.close();
});
test("unread native chunk remainder is reported at close instead of silently draining", async () => {
  const frame = serial(record()),
    f = duplex([join(frame, frame, frame)]),
    c = await openDatexSession(activeOptions(f));
  await c.read();
  const report = await c.close();
  assert.equal(report.partialBytes, frame.length * 2);
  assert.equal(f.stats().reads, 1);
  assert.equal(c.stats().frames, 1);
});
test("awaited common callbacks hold backpressure and returning false leaves explicit ownership intact", async () => {
  const f = duplex([join(serial(record()), serial(record()))]),
    api = createHealthApi({
      monitor: datexDevice(
        { ppg: { kind: "waveform", names: ["PLETH"] } },
        {
          connect: (_input, signal) =>
            openDatexSession(activeOptions(f, { signal })),
        },
      ),
    }),
    d = await api.start("monitor", {}),
    hold = deferred();
  let callbacks = 0;
  const running = consumeHealthStream(d.stream("ppg"), async (reading) => {
    assert.equal(reading.raw.receivedPacketIndex, callbacks++);
    await hold.promise;
    return false;
  });
  await until(() => callbacks === 1);
  assert.equal(d.api.connection().stats().frames, 1);
  assert.equal(f.writes.length, 2);
  hold.resolve();
  assert.deepEqual(await running, { readings: 1, reason: "stopped" });
  assert.equal(d.api.connection().closed, false);
  assert.equal((await d.getPpg()).raw.receivedPacketIndex, 1);
  await api.close();
  assert.equal(d.api.lastCloseResult.stopWritesCompleted, 2);
});
test("read deadline makes skipped stops and cleanup ownership uncertainty explicit", async () => {
  const f = duplex(),
    c = await openDatexSession(
      activeOptions(f, { timeoutMs: 25, closeTimeoutMs: 90 }),
    );
  await assert.rejects(c.read(), (e) => e.code === "deadline");
  const report = await c.close();
  assert.equal(report.forced, true);
  assert.equal(report.portClosed, true);
  assert.equal(report.stopFailure, "closed");
  assert.equal(report.stopWritesSkipped, 2);
  assert.equal(f.writes.length, 2);
});
test("forced active close receipt cannot be mutated into a clean receipt before supervision", async () => {
  const hold = deferred(),
    f = duplex([], { write: (_b, i) => (i === 2 ? hold.promise : undefined) }),
    c = await openDatexSession(activeOptions(f, { closeTimeoutMs: 60 })),
    r = await c.close();
  assert.equal(r.forced, true);
  assert.ok(Object.isFrozen(r));
  assert.throws(() => {
    r.forced = false;
  }, TypeError);
  hold.resolve();
  assert.equal((await c.close()).forced, true);
});
test("late acquired port with pending native readiness remains quarantined after its late cleanup bound", async () => {
  const opened = deferred(),
    ready = deferred(),
    f = duplex();
  f.port.ready = ready.promise;
  let called = false;
  const opening = openDatexSession(
      activeOptions(f, {
        timeoutMs: 20,
        closeTimeoutMs: 60,
        openPort: () => {
          called = true;
          return opened.promise;
        },
      }),
    ),
    rejected = assert.rejects(
      opening,
      (e) =>
        e instanceof DatexStartupError &&
        e.code === "deadline" &&
        e.closeResult.forced,
    );
  await until(() => called);
  await rejected;
  opened.resolve(f.port);
  await until(() => f.stats().closes === 1);
  await delay(60);
  ready.resolve();
  await delay(5);
  f.reopen();
  await assert.rejects(
    openDatexFeed({ ...feedOptions, openPort: () => f.port }),
    (e) => e.code === "ownership",
  );
  assert.equal(f.writes.length, 0);
  assert.equal(f.stats().closes, 1);
});
test("late acquired port can release only after both readiness and native close settle within the cleanup bound", async () => {
  const opened = deferred(),
    ready = deferred(),
    f = duplex();
  f.port.ready = ready.promise;
  let called = false;
  const opening = openDatexSession(
      activeOptions(f, {
        timeoutMs: 20,
        closeTimeoutMs: 150,
        openPort: () => {
          called = true;
          return opened.promise;
        },
      }),
    ),
    rejected = assert.rejects(opening, (e) => e.code === "deadline");
  await until(() => called);
  await rejected;
  opened.resolve(f.port);
  await until(() => f.stats().closes === 1);
  ready.resolve();
  await delay(5);
  f.reopen();
  const c = await openDatexFeed({ ...feedOptions, openPort: () => f.port });
  await c.close();
  assert.equal(f.writes.length, 0);
});
