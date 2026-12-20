import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import { openByteSession } from "../dist/local/byte-session.js";
import { BytePortError } from "../dist/local/ports.js";
import {
  datexDevice,
  openDatexFeed,
  createDatexFramer,
} from "../dist/clinical/datex.js";
import {
  options,
  feedOptions,
  bytePort,
  physiologicalRecord,
  serial,
  record,
  waveform,
  join,
  source,
} from "./fixtures/datex-feed.mjs";
const mapping = {
  profile: true,
  heartRate: { kind: "numeric", class: "basic", group: "ecg", fields: ["hr"] },
  ppg: { kind: "waveform", names: ["PLETH"] },
  activity: true,
};
const device = (mapping, f, extra = {}) =>
  createHealthApi({
    monitor: datexDevice(mapping, {
      connect: (_input, signal) =>
        openDatexFeed({
          ...feedOptions,
          ...extra,
          signal,
          openPort: () => f.port,
        }),
    }),
  });
test("few-line common startup/profile is idle;numeric and wave getters preserve raw native references and source clocks", async () => {
  const f = bytePort([join(serial(physiologicalRecord()), serial(record()))]),
    api = device(mapping, f),
    d = await api.start("monitor", {});
  try {
    assert.equal(f.stats().reads, 0);
    const profile = await d.getProfile();
    assert.equal(profile.data.profile.mode, "passive-authorized-serial");
    assert.equal(f.stats().reads, 0);
    const hr = await d.getHeartRate();
    assert.equal(hr.status, "ok");
    assert.equal(hr.data.heartRate.records[0].value.values.hr, 72);
    assert.equal(
      hr.data.heartRate.records[0].subrecord,
      hr.raw.frame.record.subrecords[0],
    );
    assert.equal(
      hr.data.heartRate.records[0].value.group,
      hr.raw.frame.record.subrecords[0].data.ecg,
    );
    assert.equal(hr.raw.source.targetUserId, source.targetUserId);
    assert.equal(hr.raw.receivedTimeMs, 12345);
    const ppg = await d.getPpg();
    assert.ok(ppg.data.ppg.records[0].value.samples instanceof Int16Array);
    assert.equal(ppg.raw.receivedPacketIndex, 1);
    assert.equal(f.stats().reads, 1);
    assert.equal(d.api.connection().stats().frames, 2);
  } finally {
    await api.close();
    assert.equal(d.api.lastCloseResult.forced, false);
    assert.equal(d.api.lastCloseResult.nativeAcquisitionStopped, false);
  }
});
test("native feed consumes one frame per demand and preserves unread bytes of a host chunk without another queue", async () => {
  const frame = serial(record()),
    f = bytePort([join(frame, frame, frame)]),
    c = await openDatexFeed({ ...feedOptions, openPort: () => f.port });
  assert.equal(f.stats().reads, 0);
  const a = await c.read();
  assert.equal(a.receivedPacketIndex, 0);
  assert.equal(c.stats().frames, 1);
  assert.equal(c.stats().serialBytes, frame.length);
  const report = await c.close();
  assert.equal(report.partialBytes, frame.length * 2);
  assert.equal(report.forced, false);
  assert.equal(f.stats().maxReaders, 1);
});
test("serial fragments retain the receipt of the final chunk and no device clock is overwritten", async () => {
  const frame = serial(physiologicalRecord()),
    f = bytePort([
      { bytes: frame.slice(0, 23), receivedTimeMs: 10 },
      { bytes: frame.slice(23), receivedTimeMs: 20 },
    ]),
    c = await openDatexFeed({ ...feedOptions, openPort: () => f.port });
  try {
    const r = await c.read();
    assert.equal(r.receivedTimeMs, 20);
    assert.equal(r.frame.record.header.timeSeconds, 0xfedcba98);
    assert.equal(r.frame.record.subrecords[0].timeSeconds, 0x87654321);
  } finally {
    await c.close();
  }
});
test("shared port ownership rejects a second owner and confirmed close allows reuse", async () => {
  const f = bytePort(),
    a = await openDatexFeed({ ...feedOptions, openPort: () => f.port });
  try {
    await assert.rejects(
      openDatexFeed({ ...feedOptions, openPort: () => f.port }),
      { code: "ownership" },
    );
    assert.equal(f.port.closed, false);
  } finally {
    await a.close();
  }
  f.reopen();
  const b = await openDatexFeed({ ...feedOptions, openPort: () => f.port });
  await b.close();
  assert.equal(f.stats().closes, 2);
});
test("concurrent native readers reject busy without canceling the first demand", async () => {
  const f = bytePort(),
    c = await openDatexFeed({ ...feedOptions, openPort: () => f.port });
  try {
    const pending = c.read();
    await assert.rejects(c.read(), { code: "busy" });
    f.push(serial(record()));
    assert.equal((await pending).receivedPacketIndex, 0);
    assert.equal(c.closed, false);
  } finally {
    await c.close();
  }
});

test("Datex uses the canonical byte-port lease shared with other protocol owners", async () => {
  const f = bytePort(),
    c = await openDatexFeed({ ...feedOptions, openPort: () => f.port });
  try {
    await assert.rejects(
      openByteSession(
        { source, openPort: () => f.port },
        { feed: () => 0, stats: () => ({ pendingBytes: 0 }) },
        (x) => x,
        1,
        BytePortError,
      ),
      { code: "ownership" },
    );
    assert.equal(f.port.closed, false);
  } finally {
    await c.close();
  }
});

test("forced native cleanup stays visible and does not release its uncertain port lease", async () => {
  let closed = false;
  const p = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    read: () => new Promise(() => {}),
    close: async () => {
      closed = true;
      return { forced: true };
    },
  };
  const c = await openDatexFeed({
    ...feedOptions,
    closeTimeoutMs: 20,
    openPort: () => p,
  });
  assert.equal((await c.close()).forced, true);
  closed = false;
  await assert.rejects(openDatexFeed({ ...feedOptions, openPort: () => p }), {
    code: "ownership",
  });
});

test("feed options are snapshotted and reject unknown fields/accessors before any source opens", async () => {
  let opened = 0,
    getters = 0;
  for (const o of [
    { ...feedOptions, request: true },
    { ...feedOptions, source: { ...source, targetUserId: "bad\nowner" } },
    { ...feedOptions, signal: {} },
    {
      ...feedOptions,
      get mode() {
        getters++;
        return "passive-authorized-serial";
      },
    },
  ]) {
    Object.defineProperty(o, "openPort", {
      value: () => {
        opened++;
        return bytePort().port;
      },
      enumerable: true,
    });
    await assert.rejects(openDatexFeed(o), { code: "input" });
  }
  assert.equal(opened, 0);
  assert.equal(getters, 0);
});
test("waiting common getters reject busy;normal stream return keeps the native source ready", async () => {
  const f = bytePort([serial(record()), serial(record())]),
    api = device(mapping, f),
    d = await api.start("monitor", {});
  try {
    const s = d.stream("ppg"),
      r = await s.next();
    assert.equal(r.value.status, "ok");
    await s.return();
    assert.equal(d.state(), "ready");
    assert.equal(f.port.closed, false);
    const p = d.getHeartRate();
    await new Promise((r) => setTimeout(r, 0));
    const busy = await d.getPpg();
    assert.equal(busy.status, "source-error");
    assert.equal(busy.code, "busy");
    assert.equal(d.state(), "ready");
    f.push(serial(physiologicalRecord()));
    assert.equal((await p).status, "ok");
  } finally {
    await api.close();
  }
});
test("bounded unrelated-record skips never cache old values or hide a new source", async () => {
  const f = bytePort([join(serial(record()), serial(record()))]),
    api = createHealthApi({
      monitor: datexDevice(
        { heartRate: mapping.heartRate },
        {
          maxSkippedReadings: 1,
          connect: () =>
            openDatexFeed({ ...feedOptions, openPort: () => f.port }),
        },
      ),
    }),
    d = await api.start("monitor", {});
  try {
    assert.equal((await d.getHeartRate()).status, "source-error");
    assert.equal(f.port.closed, true);
  } finally {
    await api.close();
  }
});
test("caller abort and deadline close the shared owner and clear partial decoder state", async () => {
  for (const kind of ["abort", "deadline"]) {
    const f = bytePort([Uint8Array.of(126, 1)]),
      abort = new AbortController(),
      c = await openDatexFeed({
        ...feedOptions,
        timeoutMs: kind === "deadline" ? 20 : 1000,
        signal: abort.signal,
        openPort: () => f.port,
      });
    const pending = c.read();
    if (kind === "abort") abort.abort();
    await assert.rejects(pending, {
      code: kind === "abort" ? "aborted" : "deadline",
    });
    assert.equal(c.closed, true);
    assert.equal(c.stats().pendingBytes, 0);
    assert.equal(f.port.closed, true);
  }
});
test("checksum faults preserve the Datex public error class and close before any later record is read", async () => {
  const bad = serial(record());
  bad[3] ^= 1;
  const f = bytePort([join(bad, serial(record()))]),
    c = await openDatexFeed({ ...feedOptions, openPort: () => f.port });
  await assert.rejects(c.read(), { name: "DatexError", code: "checksum" });
  assert.equal(c.closed, true);
  assert.equal(c.stats().frames, 0);
  assert.equal(f.stats().reads, 1);
});
test("native class and opaque selectors preserve exact records without normalization", async () => {
  const f = bytePort([
      join(
        serial(physiologicalRecord([2, 1])),
        serial(
          record([{ type: 23, bytes: Uint8Array.of(3, 4) }], { mainType: 5 }),
        ),
      ),
    ]),
    api = device(
      {
        eeg: { kind: "physiology", classes: ["ext2"] },
        events: { kind: "opaque", mainTypes: [5], subtypes: [23] },
      },
      f,
    ),
    d = await api.start("monitor", {});
  try {
    const eeg = await d.getEeg();
    assert.equal(eeg.data.eeg.records[0].value.class, "ext2");
    const events = await d.getEvents();
    assert.deepEqual([...events.data.events.records[0].value.raw], [3, 4]);
  } finally {
    await api.close();
  }
});
test("plug/DRI filters are explicit and every selected record keeps its native coordinate", async () => {
  const f = bytePort([serial(physiologicalRecord())]),
    api = device(
      {
        heartRate: { ...mapping.heartRate, plugIds: [0x8123], driLevels: [10] },
      },
      f,
    ),
    d = await api.start("monitor", {});
  try {
    const r = await d.getHeartRate();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.frame.record.header.plugId, 0x8123);
  } finally {
    await api.close();
  }
});
test("mapping registration rejects unknown fields,invalid class/group combinations and accessors without executing them", () => {
  let calls = 0;
  for (const bad of [
    { kind: "numeric", class: "ext1", group: "ecg", fields: ["hr"] },
    { kind: "numeric", class: "basic", group: "ecg", fields: ["hr", "hr"] },
    { kind: "waveform", names: ["invented"] },
    { kind: "physiology", classes: [] },
    { kind: "opaque", mainTypes: [5], names: ["ECG1"] },
    {
      get kind() {
        calls++;
        return "numeric";
      },
    },
  ])
    assert.throws(
      () => datexDevice({ heartRate: bad }, { connect: () => null }),
      { code: "input" },
    );
  assert.equal(calls, 0);
});
test("host session owner/packet-index checks reject wrong provenance before delivering data", async () => {
  for (const fault of ["owner", "index", "unbranded"]) {
    const framed = createDatexFramer(options).push(
      serial(physiologicalRecord()),
    )[0];
    let closed = false;
    const c = {
      source,
      metadata: () => ({
        ...options,
        mode: "passive-authorized-serial",
        maxRecordBytes: 1490,
        maxSubrecords: 8,
        maxChunkBytes: 65536,
      }),
      get closed() {
        return closed;
      },
      stats: () => ({}),
      close: async () => {
        closed = true;
        return { forced: false };
      },
      read: async () => ({
        source: {
          ...source,
          targetUserId: fault === "owner" ? "another" : source.targetUserId,
        },
        receivedTimeMs: 1,
        receivedPacketIndex: fault === "index" ? 1 : 0,
        frame:
          fault === "unbranded"
            ? { ...framed, record: { ...framed.record } }
            : framed,
      }),
    };
    const api = createHealthApi({
        monitor: datexDevice(
          { heartRate: mapping.heartRate },
          { connect: () => c },
        ),
      }),
      d = await api.start("monitor", {});
    try {
      assert.equal((await d.getHeartRate()).status, "source-error");
      assert.equal(closed, true);
    } finally {
      await api.close();
    }
  }
});
