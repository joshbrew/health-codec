import test from "node:test";
import assert from "node:assert/strict";
import {
  openDatexSession,
  openDatexFeed,
  datexDevice,
  decodeDatexRequest,
  createDatexFramer,
  datexSerialSettings,
  DatexStartupError,
} from "../dist/clinical/datex.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  duplex,
  activeOptions,
  startup,
  shutdown,
  deferred,
  until,
} from "./fixtures/datex-active.mjs";
import {
  record,
  serial,
  join,
  physiologicalRecord,
  feedOptions,
} from "./fixtures/datex-feed.mjs";
const code = (n) => (e) => e?.code === n;
const inspect = (bytes) =>
  decodeDatexRequest(
    createDatexFramer({ profile: "datex-dri-40byte" }).push(bytes)[0].record
      .raw,
    { profile: "datex-dri-40byte" },
  );

test("explicit startup preserves order, configures host UART, and leaves first demand unread", async () => {
  const f = duplex([join(serial(physiologicalRecord()), serial(record()))]),
    o = activeOptions(f),
    c = await openDatexSession(o);
  assert.deepEqual(f.context.settings, datexSerialSettings);
  assert.equal(f.context.timeoutMs, 1000);
  assert.equal(f.context.closeTimeoutMs, 80);
  assert.equal(f.context.signal.aborted, false);
  assert.equal(f.stats().reads, 0);
  assert.equal(f.writes.length, 2);
  assert.equal(inspect(f.writes[0]).intervalSeconds, 5);
  assert.equal(inspect(f.writes[1]).requestType, 0);
  assert.equal(c.metadata().readiness, "host-writes-completed");
  assert.equal(c.metadata().declaredWaveformSamplesPerSecond, 100);
  const hr = await c.read(),
    ppg = await c.read();
  assert.equal(hr.receivedPacketIndex, 0);
  assert.equal(ppg.receivedPacketIndex, 1);
  assert.equal(f.stats().reads, 1);
  assert.equal(hr.frame.record.header.timeSeconds, 0xfedcba98);
  assert.equal(hr.frame.record.subrecords[0].timeSeconds, 0x87654321);
  assert.deepEqual(
    [...ppg.frame.record.subrecords[0].samples],
    [1, -2, 125, 126],
  );
  assert.equal(c.stats().observedRecords, 2);
  const r = await c.close();
  assert.equal(r.forced, false);
  assert.equal(r.stopWritesCompleted, 2);
  assert.equal(r.nativeRequestAcknowledged, false);
  assert.equal(r.nativeAcquisitionStopped, false);
  assert.deepEqual(f.events, [
    "write:0",
    "write:1",
    "write:2",
    "write:3",
    "close",
  ]);
  assert.equal(inspect(f.writes[2]).requestType, 1);
  assert.equal(inspect(f.writes[3]).intervalSeconds, 0);
  assert.equal(await c.close(), r);
  assert.equal(f.stats().closes, 1);
  assert.equal(f.writeStats().maxWriters, 1);
});
test("passive feed still never invokes a supplied writer", async () => {
  const f = duplex(),
    c = await openDatexFeed({ ...feedOptions, openPort: () => f.port });
  await c.close();
  assert.equal(f.writes.length, 0);
});
test("plan/source/accepted IDs are inert snapshots, and no internal encoded bytes are exposed", async () => {
  const f = duplex([serial(record())]),
    o = structuredClone({ ...activeOptions(f), openPort: undefined });
  o.openPort = (ctx) => {
    f.context = ctx;
    return f.port;
  };
  const c = await openDatexSession(o);
  o.startup[0].intervalSeconds = 99;
  o.startup[1].waveformIds[0] = 1;
  o.shutdown.length = 0;
  o.expectedDriLevels[0] = 255;
  o.source.deviceId = "changed";
  assert.equal(c.plan().startup[0].intervalSeconds, 5);
  assert.equal(c.plan().startup[1].waveformIds[0], 8);
  assert.ok(Object.isFrozen(c.plan().startup[1].sampleRatesHz));
  assert.equal(c.source.deviceId, "monitor");
  await c.read();
  await c.close();
  assert.equal(f.writes.length, 4);
});
test("reviewed displayed subscription must precede trends; no hidden prerequisite is added", async () => {
  const f = duplex(),
    trend = { ...startup[0], recordType: 2, intervalSeconds: 10 };
  await assert.rejects(
    openDatexSession(activeOptions(f, { startup: [trend, startup[0]] })),
    code("input"),
  );
  assert.equal(f.writes.length, 0);
  const c = await openDatexSession(
    activeOptions(f, { startup: [startup[0], trend] }),
  );
  assert.equal(f.writes.length, 2);
  assert.equal(inspect(f.writes[1]).recordType, 2);
  await c.close();
});
for (const [name, patch, expected] of [
  [
    "601 sample budget",
    {
      startup: [
        { ...startup[1], waveformIds: [1, 8], sampleRatesHz: [300, 301] },
      ],
      shutdown: [shutdown[0]],
    },
    "capacity",
  ],
  [
    "rate count mismatch",
    { startup: [{ ...startup[1], sampleRatesHz: [100, 100] }] },
    "capacity",
  ],
  ["missing stop", { shutdown: [shutdown[0]] }, "input"],
  ["duplicate startup", { startup: [startup[0], startup[0]] }, "input"],
  [
    "multiple waveform requests",
    { startup: [startup[1], { ...startup[1], driLevel: 10 }] },
    "input",
  ],
  [
    "negative active interval",
    { startup: [{ ...startup[0], intervalSeconds: -1 }] },
    "input",
  ],
  [
    "timed waveform startup",
    { startup: [{ ...startup[1], requestType: 2 }] },
    "input",
  ],
  [
    "nonzero shutdown interval",
    { shutdown: [{ ...shutdown[1], intervalSeconds: 5 }, shutdown[0]] },
    "input",
  ],
  ["empty accepted levels", { expectedDriLevels: [] }, "input"],
  ["duplicate accepted IDs", { expectedPlugIds: [1, 1] }, "input"],
  ["extra API options", { pollIntervalMs: 1 }, "input"],
])
  test(`rejects ${name} before touching a host port`, async () => {
    const f = duplex();
    let opened = 0;
    await assert.rejects(
      openDatexSession(
        activeOptions(f, {
          ...patch,
          openPort: () => {
            opened++;
            return f.port;
          },
        }),
      ),
      code(expected),
    );
    assert.equal(opened, 0);
  });
test("600 declared samples per second fit the active plan", async () => {
  const f = duplex(),
    c = await openDatexSession(
      activeOptions(f, {
        startup: [
          { ...startup[1], waveformIds: [1, 8], sampleRatesHz: [300, 300] },
        ],
        shutdown: [shutdown[0]],
      }),
    );
  assert.equal(c.metadata().declaredWaveformSamplesPerSecond, 600);
  await c.close();
});
test("accessor and sparse plans/IDs fail without running getters", async () => {
  let called = 0;
  const getter = {
      get kind() {
        called++;
        return "physiology";
      },
    },
    ids = [10];
  Object.defineProperty(ids, "0", {
    get() {
      called++;
      return 10;
    },
  });
  for (const patch of [
    { startup: [getter] },
    { startup: Array(2) },
    { expectedDriLevels: ids },
  ])
    await assert.rejects(
      openDatexSession(activeOptions(duplex(), patch)),
      code("input"),
    );
  assert.equal(called, 0);
});
test("unexpected DRI level closes before delivery and records unacknowledged stops", async () => {
  const f = duplex([serial(record())]),
    c = await openDatexSession(activeOptions(f, { expectedDriLevels: [9] }));
  await assert.rejects(c.read(), code("capability"));
  assert.equal(c.stats().observedRecords, 0);
  assert.equal((await c.close()).stopWritesCompleted, 2);
  assert.equal(c.closed, true);
});
test("unexpected plug ID fails the host ownership filter", async () => {
  const f = duplex([serial(record())]),
    c = await openDatexSession(activeOptions(f, { expectedPlugIds: [1] }));
  await assert.rejects(c.read(), code("ownership"));
  assert.equal((await c.close()).forced, false);
});
test("concurrent native read is busy without canceling admitted demand", async () => {
  const f = duplex(),
    c = await openDatexSession(activeOptions(f)),
    reading = c.read();
  await until(() => f.stats().reads === 1);
  await assert.rejects(c.read(), code("busy"));
  assert.equal(c.closed, false);
  f.push(serial(record()));
  assert.equal((await reading).receivedPacketIndex, 0);
  await c.close();
  assert.equal(f.stats().maxReaders, 1);
});
test("close during pending read writes stops before native cleanup and rejects delivery", async () => {
  const f = duplex(),
    c = await openDatexSession(activeOptions(f)),
    reading = c.read();
  const rejected = assert.rejects(reading, code("closed"));
  await until(() => f.stats().reads === 1);
  const r = await c.close();
  await rejected;
  assert.equal(r.forced, false);
  assert.equal(r.stopWritesCompleted, 2);
  assert.equal(f.context.signal.aborted, true);
});
test("caller abort after startup performs bounded stops and preserves aborted error", async () => {
  const f = duplex(),
    ac = new AbortController(),
    c = await openDatexSession(activeOptions(f, { signal: ac.signal })),
    read = c.read(),
    rejected = assert.rejects(read, code("aborted"));
  await until(() => f.stats().reads === 1);
  ac.abort();
  const r = await c.close();
  await rejected;
  assert.equal(r.stopWritesCompleted, 2);
  assert.equal(r.forced, false);
});
test("startup write rejection attempts reviewed stop plan without retrying startup", async () => {
  const f = duplex([], {
    write: async (_b, i) => {
      if (i === 1) throw Error("failed");
    },
  });
  await assert.rejects(openDatexSession(activeOptions(f)), code("transport"));
  assert.equal(f.writes.length, 4);
  assert.equal(f.stats().closes, 1);
  assert.equal(inspect(f.writes[2]).requestType, 1);
});
test("stalled startup write is quarantined; cleanup never overlaps a stop", async () => {
  const hold = deferred(),
    f = duplex([], { write: () => hold.promise }),
    started = performance.now();
  await assert.rejects(
    openDatexSession(activeOptions(f, { timeoutMs: 35, closeTimeoutMs: 60 })),
    code("deadline"),
  );
  assert.ok(performance.now() - started < 500);
  assert.equal(f.writes.length, 1);
  assert.equal(f.stats().closes, 1);
  assert.equal(f.writeStats().maxWriters, 1);
  hold.resolve();
  await until(() => f.writeStats().active === 0);
  f.reopen();
  await assert.rejects(
    openDatexFeed({ ...feedOptions, openPort: () => f.port }),
    code("ownership"),
  );
  assert.equal(f.stats().closes, 1);
});
test("stop deadline prevents a late second stop and preserves forced receipt after late completion", async () => {
  const hold = deferred(),
    f = duplex([], { write: (_b, i) => (i === 2 ? hold.promise : undefined) }),
    c = await openDatexSession(activeOptions(f, { closeTimeoutMs: 60 })),
    started = performance.now(),
    r = await c.close();
  assert.ok(performance.now() - started < 500);
  assert.equal(r.forced, true);
  assert.equal(r.stopFailure, "deadline");
  assert.equal(r.stopWritesAttempted, 1);
  assert.equal(r.stopWritesCompleted, 0);
  assert.equal(r.stopWritesSkipped, 2);
  hold.resolve();
  await until(() => f.writeStats().active === 0);
  assert.equal(f.writes.length, 3);
  assert.equal(c.stats().lateWriteCompletions, 1);
  assert.equal(await c.close(), r);
});
test("stop transport failure is reported even when the port itself closes cleanly", async () => {
  const f = duplex([], {
      write: (_b, i) => {
        if (i === 2) throw Error("stop rejected");
      },
    }),
    c = await openDatexSession(activeOptions(f)),
    r = await c.close();
  assert.equal(r.stopFailure, "transport");
  assert.equal(r.forced, true);
  assert.equal(r.portClosed, true);
  assert.equal(f.writes.length, 3);
});
test("late port acquisition after aborted setup cannot dispatch a startup write", async () => {
  let opened = false;
  const hold = deferred(),
    f = duplex(),
    ac = new AbortController(),
    p = openDatexSession(
      activeOptions(f, {
        signal: ac.signal,
        openPort: () => {
          opened = true;
          return hold.promise;
        },
      }),
    ),
    rejected = assert.rejects(p, code("aborted"));
  await until(() => opened);
  ac.abort();
  await rejected;
  hold.resolve(f.port);
  await until(() => f.stats().closes === 1);
  assert.equal(f.writes.length, 0);
});
test("existing canonical owner prevents active acquisition without writes or closing the first owner", async () => {
  const f = duplex([serial(record())]),
    passive = await openDatexFeed({ ...feedOptions, openPort: () => f.port });
  await assert.rejects(openDatexSession(activeOptions(f)), code("ownership"));
  assert.equal(f.writes.length, 0);
  assert.equal(f.stats().closes, 0);
  await passive.read();
  await passive.close();
});
test("shared generic getters retain active native types, one cursor and close receipt", async () => {
  const f = duplex([join(serial(physiologicalRecord()), serial(record()))]),
    api = createHealthApi({
      monitor: datexDevice(
        {
          profile: true,
          heartRate: {
            kind: "numeric",
            class: "basic",
            group: "ecg",
            fields: ["hr"],
          },
          ppg: { kind: "waveform", names: ["PLETH"] },
        },
        {
          connect: (_input, signal) =>
            openDatexSession(activeOptions(f, { signal })),
        },
      ),
    }),
    d = await api.start("monitor", {});
  assert.equal(
    (await d.getProfile()).data.profile.readiness,
    "host-writes-completed",
  );
  assert.equal(f.stats().reads, 0);
  const hr = await d.getHeartRate(),
    ppg = await d.getPpg();
  assert.equal(hr.data.heartRate.records[0].value.values.hr, 72);
  assert.equal(ppg.raw.receivedPacketIndex, 1);
  assert.equal(d.api.connection().plan().startup.length, 2);
  await api.close();
  assert.equal(d.api.lastCloseResult.stopWritesCompleted, 2);
  assert.equal(d.api.lastCloseResult.nativeRequestAcknowledged, false);
});
test("failed active setup retains its forced native close receipt on the common handle", async () => {
  const f = duplex([], {
      write: () => {
        throw Error("failed startup and stops");
      },
    }),
    api = createHealthApi({
      monitor: datexDevice(
        { profile: true },
        { connect: () => openDatexSession(activeOptions(f)) },
      ),
    }),
    d = api.device("monitor");
  const result = await d.setup({});
  assert.equal(result.status, "source-error");
  assert.equal(d.api.lastCloseResult.forced, true);
  assert.equal(d.api.lastCloseResult.startupWritesAttempted, 1);
  assert.equal(d.api.lastCloseResult.stopFailure, "transport");
  await api.close();
  assert.equal(d.api.lastCloseResult.forced, true);
  const f2 = duplex([], {
    write: () => {
      throw Error("failure");
    },
  });
  await assert.rejects(
    openDatexSession(activeOptions(f2)),
    (e) =>
      e instanceof DatexStartupError &&
      e.code === "transport" &&
      e.closeResult.forced &&
      Object.isFrozen(e.closeResult),
  );
});
