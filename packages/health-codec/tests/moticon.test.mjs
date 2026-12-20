import test from "node:test";
import assert from "node:assert/strict";
import {
  openMoticonText,
  moticonTextDevice,
  moticonUdpDevice,
  connectMoticonUdp,
  decodeMoticonUdp,
  moticonTextHeader,
  moticonUdpHeader,
  MoticonError,
} from "../dist/local/moticon.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  source,
  header,
  labels,
  rows,
  text,
  bytes,
  layout,
  datagramPort,
} from "./fixtures/moticon.mjs";
const code = (c) => (e) => e instanceof MoticonError && e.code === c;
test("file preserves two-foot columns,COP,unknowns,gaps,non-finites,events and negative zero", async () => {
  const c = await openMoticonText(bytes(), { source });
  try {
    const r = await c.read(),
      b = r.batch;
    assert.equal(b.rows, 2);
    assert.equal(b.done, true);
    assert.deepEqual(b.rawRows, rows);
    assert.deepEqual([...b.times], [0.01, 0.03]);
    assert.equal(b.header.columns[6].kind, "centerOfPressure");
    assert.equal(b.header.columns[9].kind, "other");
    assert.equal(b.header.metadata.filter((m) => m.key === "Custom").length, 2);
    const right = b.channels.find((c) => c.column.index === 2);
    assert.ok(Number.isNaN(right.values[0]));
    assert.equal(right.present[0], 0);
    assert.ok(Number.isNaN(b.channels[1].values[1]));
    assert.equal(b.channels[1].present[1], 1);
    assert.ok(
      Object.is(b.channels.find((c) => c.column.index === 4).values[0], -0),
    );
    assert.equal(
      b.channels.find((c) => c.column.index === 5).values[1],
      -Infinity,
    );
    assert.deepEqual(b.events, [
      {
        rowIndex: 0,
        time: 0.01,
        group: "Right Events",
        label: "heel strike",
        value: 1,
      },
    ]);
    assert.equal(b.header.clock.unit, "s");
    assert.equal(
      b.header.metadata.find((m) => m.key === "Start timestamp").value,
      "1700000000000",
    );
  } finally {
    assert.deepEqual(await c.close(), {
      forced: false,
      hostSourceClosed: false,
    });
  }
});
test("UTF8 and CRLF split at every byte with batchRows1 retain exact row order", async () => {
  const c = await openMoticonText(new Blob(["\uFEFF",text.replaceAll("\n", "\r\n")]), {
    source,
    chunkBytes: 1,
    batchRows: 1,
  });
  try {
    const a = await c.read(),
      b = await c.read();
    assert.equal(a.batch.done, false);
    assert.equal(b.batch.done, true);
    assert.equal(b.batch.rowStart, 1);
    assert.equal(a.batch.header.columns[1].unit, "N/cm²");
    assert.deepEqual(a.batch.rawRows, [rows[0]]);
  } finally {
    await c.close();
  }
});
test("memory input snapshots once before async header reads", async () => {
  const original = bytes(),
    p = openMoticonText(original, { source });
  original.fill(0);
  const c = await p;
  assert.equal((await c.read()).batch.rows, 2);
  await c.close();
});
test("lazy custom ranges are bounded and no whole recording read is needed", async () => {
  const raw = bytes(),
    requests = [];
  const c = await openMoticonText(
    {
      size: raw.length,
      async read(o, n) {
        requests.push(n);
        return raw.slice(o, o + n);
      },
    },
    { source, chunkBytes: 37, batchRows: 1 },
  );
  assert.ok(requests.every((n) => n <= 37));
  const count = requests.length;
  await c.read();
  assert.ok(requests.length >= count);
  await c.close();
});
for (const [name, data] of [
  ["ragged", header + "\n0.1\t1\n"],
  ["numeric junk", text.replace("1.25", "1oops")],
  ["infinite time", text.replace("0.01", "inf")],
  ["repeated header", text + "# added\n"],
  ["NUL", text.replace("heel strike", "x\0y")],
  ["broken UTF8", new Uint8Array([35, 32, 0xff, 10])],
])
  test("rejects " + name, async () => {
    await assert.rejects(async () => {
      const c = await openMoticonText(
        typeof data === "string" ? new TextEncoder().encode(data) : data,
        { source },
      );
      try {
        await c.read();
      } finally {
        await c.close();
      }
    }, code("format"));
  });
test("missing metadata,duplicate labels and ambiguous time labels rejected", () => {
  for (const lines of [
    [...header.split("\n").filter((l) => !l.startsWith("# Duration"))],
    [...header.split("\n").slice(0, -1), "# time\tx\tx"],
    [...header.split("\n").slice(0, -1), "# seconds\tx"],
  ])
    assert.throws(() => moticonTextHeader(lines, "clock"), code("format"));
});
test("file,line,header,column and batch limits checked", async () => {
  for (const opts of [
    { maxBytes: 10 },
    { maxLineBytes: 32 },
    { maxHeaderBytes: 32 },
    { maxColumns: 2 },
  ])
    await assert.rejects(
      openMoticonText(bytes(), { source, ...opts }),
      code("capacity"),
    );
  for (const opts of [{ batchRows: 0 }, { chunkBytes: 0 }, { timeoutMs: 0 }])
    await assert.rejects(
      openMoticonText(bytes(), { source, ...opts }),
      code("input"),
    );
});
test("range deadline and abort stop waiting without logging source content", async () => {
  await assert.rejects(
    openMoticonText(
      { size: 100, read: () => new Promise(() => {}) },
      { source, timeoutMs: 5 },
    ),
    code("deadline"),
  );
  const ac = new AbortController(),
    p = openMoticonText(
      { size: 100, read: () => new Promise(() => {}) },
      { source, signal: ac.signal },
    );
  ac.abort();
  await assert.rejects(p, code("aborted"));
});
test("concurrent file reads fail without consuming a second cursor", async () => {
  const raw = bytes();
  let block = false,
    release;
  const c = await openMoticonText(
    {
      size: raw.length,
      async read(o, n) {
        if (block) await new Promise((r) => (release = r));
        return raw.slice(o, o + n);
      },
    },
    { source, chunkBytes: 1, batchRows: 1 },
  );
  block = true;
  const a = c.read();
  await new Promise((r) => setTimeout(r, 5));
  await assert.rejects(c.read(), code("busy"));
  block = false;
  release();
  await a;
  await c.close();
  await assert.rejects(c.read(), code("closed"));
});
test("common file getters are typed projections over one raw cursor;profile consumes nothing", async () => {
  const d = createHealthApi({
    d: moticonTextDevice(
      {
        pressure: true,
        force: true,
        activity: true,
        events: true,
        profile: true,
      },
      { source, open: bytes },
    ),
  }).device("d");
  await d.start({});
  try {
    const p = await d.getProfile();
    assert.equal(p.status, "ok");
    assert.equal(p.data.profile.columns.length, labels.length);
    const r = await d.getPressure();
    assert.equal(r.status, "ok");
    assert.equal(r.data.pressure.channels.length, 2);
    assert.equal(r.raw.batch.events[0].value, 1);
    assert.equal(r.data.pressure.channels[0].values[0], 1.25);
    assert.equal(d.api.stats().pulls, 2);
  } finally {
    await d.disconnect();
  }
});
test("unavailable physiology fails during setup,not silently empty data", async () => {
  const d = createHealthApi({
    d: moticonTextDevice(
      { gyroscope: true },
      {
        source,
        open: () =>
          new TextEncoder().encode(
            header.replace("right angular Z[dps]", "unknown[-]") +
              "\n" +
              rows[0],
          ),
      },
    ),
  }).device("d");
  await assert.rejects(d.start({}));
});
test("UDP whitespace numeric grammar uses host layout,retains bytes/clocks and snapshots inputs", () => {
  const raw = new TextEncoder().encode(" 12.5\t120 -0\r\n"),
    b = decodeMoticonUdp(raw, layout);
  raw.fill(0);
  assert.equal(b.rawDatagram[0], 32);
  assert.equal(b.times[0], 12.5);
  assert.equal(b.header.clock.unit, "native-unspecified");
  assert.ok(Object.is(b.channels[2].values[0], -0));
  assert.equal(b.channels[1].column.kind, "force");
});
for (const value of [
  "12.5 120",
  "12.5 120 3 4",
  "NaN 120 3",
  "12.5 0x10 3",
  "12.5 1e999 3",
  "12.5 120 3\0",
  "12.5 120 é",
])
  test("UDP rejects " + JSON.stringify(value), () =>
    assert.throws(
      () => decodeMoticonUdp(new TextEncoder().encode(value), layout),
      code("format"),
    ),
  );
test("UDP rejects wrong layout profile,clock or time position", () => {
  for (const x of [
    { ...layout, profile: "other" },
    { ...layout, clock: { ...layout.clock, unit: "s" } },
    { ...layout, columns: layout.columns.map((c) => ({ ...c, kind: "time" })) },
  ])
    assert.throws(() => moticonUdpHeader(x), code("input"));
});
test("live source copies schema and source;profile does not consume a datagram", async () => {
  const port = datagramPort(),
    copy = structuredClone(layout),
    d = createHealthApi({
      d: moticonUdpDevice(
        { force: true, profile: true },
        { source, layout: copy, openDatagrams: () => port },
      ),
    }).device("d");
  copy.columns[1].unit = "bad";
  await d.start({});
  try {
    await d.getProfile();
    assert.equal(port.reads, 0);
    const r = await d.getForce();
    assert.equal(r.status, "ok");
    assert.equal(r.data.force.channels[0].values[0], 120);
    assert.equal(r.raw.peer.port, 9000);
    assert.equal(r.data.force.channels[0].column.unit, "N");
  } finally {
    await d.disconnect();
  }
  assert.equal(port.closeCalls, 1);
  assert.equal(d.api.lastCloseResult.nativeAcquisitionStopped, false);
});
test("malformed datagrams close the selected feed", async () => {
  const p = datagramPort(["bad"]),
    c = await connectMoticonUdp({ source, layout, openDatagrams: () => p });
  await assert.rejects(c.read(), code("format"));
  assert.equal(c.closed, true);
  assert.equal(p.closeCalls, 1);
});
