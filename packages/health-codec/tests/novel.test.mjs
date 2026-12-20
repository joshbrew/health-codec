import test from "node:test";
import assert from "node:assert/strict";
import {
  openNovelAscii,
  novelAsciiDevice,
  NovelError,
} from "../dist/local/novel.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  source,
  pedarHeader,
  pedarRows,
  pedarText,
  pedarBytes,
  loadsolColumns,
  loadsolHeader,
  loadsolRows,
  loadsolText,
  loadsolBytes,
} from "./fixtures/novel.mjs";
const code = (c) => (e) => e instanceof NovelError && e.code === c;
test("pedar profile preserves all198 ordered left/right pressures and exact masks/raw/header", async () => {
  const c = await openNovelAscii("pedar-asc-99", pedarBytes(), { source });
  try {
    const r = await c.read(),
      b = r.batch;
    assert.equal(b.rows, 2);
    assert.equal(b.columns.length, 199);
    assert.equal(b.done, true);
    assert.equal(b.header.geometry, "not-present");
    assert.equal(b.header.columns[99].sensorId, 99);
    assert.equal(b.header.columns[100].side, "right");
    assert.equal(b.columns[1].values[0], 0.25);
    assert.ok(Object.is(b.columns[2].values[0], -0));
    assert.ok(Number.isNaN(b.columns[3].values[0]));
    assert.equal(b.columns[3].finite[0], 0);
    assert.equal(b.columns[101].values[0], Infinity);
    assert.deepEqual(b.rawRows, pedarRows);
    assert.deepEqual(b.header.rawLines, pedarHeader);
    assert.deepEqual([...b.columns[0].values], [0.01, 0.03]);
  } finally {
    await c.close();
  }
});
test("loadsol keeps three independent native timelines and declared sensor/phone ownership", async () => {
  const c = await openNovelAscii("loadsol-ios-ascii", loadsolBytes(), {
    source,
    columns: loadsolColumns,
  });
  try {
    const b = (await c.read()).batch;
    assert.equal(b.columns[1].values[0], 1000.25);
    assert.deepEqual([...b.columns[0].values], [0, 0.01]);
    assert.deepEqual([...b.columns[4].values], [0.005, 0.025]);
    assert.deepEqual([...b.columns[8].values], [0.006, 0.027]);
    assert.equal(b.header.layoutProvenance, "host-declared");
    assert.ok(Object.is(b.columns[9].values[0], -0));
    assert.ok(Number.isNaN(b.columns[10].values[1]));
    assert.deepEqual(b.rawRows, loadsolRows);
  } finally {
    await c.close();
  }
});
for (const profile of ["pedar-asc-99", "loadsol-ios-ascii"])
  test(
    profile +
      " supports split UTF8/BOM/CRLF,one-row batches and finite completion",
    async () => {
      const text = (
          profile === "pedar-asc-99" ? pedarText() : loadsolText()
        ).replaceAll("\n", "\r\n"),
        c = await openNovelAscii(profile, new Blob(["\uFEFF", text]), {
          source,
          columns: profile === "loadsol-ios-ascii" ? loadsolColumns : undefined,
          chunkBytes: 1,
          batchRows: 1,
        });
      try {
        const a = await c.read(),
          b = await c.read();
        assert.equal(a.batch.done, false);
        assert.equal(b.batch.done, true);
        assert.equal(b.batch.rowStart, 1);
      } finally {
        await c.close();
      }
    },
  );
for (const [name, text] of [
  ["missing mask", pedarText().replace("left insole:", "left unknown:")],
  [
    "sensor reorder",
    pedarText().replace("left insole: 1,2,", "left insole: 2,1,"),
  ],
  [
    "wrong units",
    pedarText().replace("pressure values in  kPa", "pressure values in  psi"),
  ],
  ["wrong count", pedarHeader.join("\n") + "\n0.01\t1\n"],
  ["bad time", pedarText().replace("0.01\t", "nan\t")],
  ["broken number", pedarText().replace("0.25\t", "1e900\t")],
  ["body header", pedarText() + "file name: another\n"],
  ["NUL", pedarText().replace("synthetic-only", "bad\0text")],
])
  test("pedar rejects " + name, async () => {
    await assert.rejects(async () => {
      const c = await openNovelAscii(
        "pedar-asc-99",
        new TextEncoder().encode(text),
        { source },
      );
      try {
        await c.read();
      } finally {
        await c.close();
      }
    }, code("format"));
  });
test("loadsol layout validation rejects wrong units,non-time references,duplicates and missing force", async () => {
  for (const change of [
    (c) => (c[1].unit = "kg"),
    (c) => (c[1].clockColumn = 2),
    (c) => (c[1].clockColumn = 999),
    (c) => (c[0].unit = "ms"),
    (c) => (c[1].label = c[2].label),
    (c) =>
      c.forEach((x) => {
        if (x.kind === "force") x.kind = "other";
      }),
  ]) {
    const columns = structuredClone(loadsolColumns);
    change(columns);
    await assert.rejects(
      openNovelAscii("loadsol-ios-ascii", loadsolBytes(), { source, columns }),
      code("input"),
    );
  }
});
for (const value of ["1,25", "12,34.5", "0x10", "1e999"])
  test(
    "loadsol rejects ambiguous or invalid numeric cell " + value,
    async () => {
      const text = loadsolText().replace("1,000.25", value);
      await assert.rejects(async () => {
        const c = await openNovelAscii(
          "loadsol-ios-ascii",
          new TextEncoder().encode(text),
          { source, columns: loadsolColumns },
        );
        try {
          await c.read();
        } finally {
          await c.close();
        }
      }, code("format"));
    },
  );
test("layout snapshot prevents host mutation after declaration", async () => {
  const columns = structuredClone(loadsolColumns),
    d = createHealthApi({
      d: novelAsciiDevice(
        "loadsol-ios-ascii",
        { force: true, profile: true },
        { source, columns, open: loadsolBytes },
      ),
    }).device("d");
  columns[1].unit = "wrong";
  await d.start({});
  try {
    assert.equal((await d.getProfile()).data.profile.columns[1].unit, "N");
    const r = await d.getForce();
    assert.equal(r.status, "ok");
    assert.deepEqual([...r.data.force.channels[0].times], [0, 0.01]);
    assert.deepEqual([...r.data.force.channels[3].times], [0.005, 0.025]);
    assert.notEqual(
      r.data.force.channels[0].clock.clockId,
      r.data.force.channels[3].clock.clockId,
    );
  } finally {
    await d.disconnect();
  }
});
test("common pressure/profile exposes exact native output without consuming profile cursor", async () => {
  const d = createHealthApi({
    d: novelAsciiDevice(
      "pedar-asc-99",
      { pressure: true, profile: true, activity: true },
      { source, open: pedarBytes },
    ),
  }).device("d");
  await d.start({});
  try {
    const p = await d.getProfile();
    assert.equal(p.status, "ok");
    const r = await d.getPressure();
    assert.equal(r.status, "ok");
    assert.equal(r.data.pressure.channels.length, 198);
    assert.equal(r.raw.batch.columns.length, 199);
    assert.deepEqual([...r.data.pressure.channels[0].times], [0.01, 0.03]);
    assert.equal(d.api.connection().metadata().geometry, "not-present");
    assert.equal(d.api.stats().pulls, 2);
  } finally {
    await d.disconnect();
  }
});
test("common accelerometer uses phone time,retains raw forces and unspecified native units", async () => {
  const d = createHealthApi({
    d: novelAsciiDevice(
      "loadsol-ios-ascii",
      { accelerometer: true },
      { source, columns: loadsolColumns, open: loadsolBytes },
    ),
  }).device("d");
  await d.start({});
  try {
    const r = await d.getAccelerometer();
    assert.equal(r.status, "ok");
    assert.deepEqual(
      [...r.data.accelerometer.channels[0].times],
      [0.006, 0.027],
    );
    assert.equal(
      r.data.accelerometer.channels[0].column.unit,
      "native-unspecified",
    );
    assert.equal(r.raw.batch.columns[1].values[0], 1000.25);
  } finally {
    await d.disconnect();
  }
});
test("byte,line/header/batch bounds and unsupported profile fail before uncontrolled work", async () => {
  for (const o of [
    { maxBytes: 32 },
    { maxLineBytes: 32 },
    { maxHeaderBytes: 32 },
  ])
    await assert.rejects(
      openNovelAscii("pedar-asc-99", pedarBytes(), { source, ...o }),
      code("capacity"),
    );
  for (const o of [{ batchRows: 0 }, { chunkBytes: 0 }])
    await assert.rejects(
      openNovelAscii("pedar-asc-99", pedarBytes(), { source, ...o }),
      code("input"),
    );
  await assert.rejects(
    openNovelAscii("other", pedarBytes(), { source }),
    code("input"),
  );
});
test("host range-read deadline and abort terminate waiting and keep diagnostics content-free", async () => {
  await assert.rejects(
    openNovelAscii(
      "pedar-asc-99",
      { size: 100, read: () => new Promise(() => {}) },
      { source, timeoutMs: 5 },
    ),
    code("deadline"),
  );
  const ac = new AbortController(),
    p = openNovelAscii(
      "pedar-asc-99",
      { size: 100, read: () => new Promise(() => {}) },
      { source, signal: ac.signal },
    );
  ac.abort();
  await assert.rejects(p, code("aborted"));
});
test("owned bytes are snapshotted before asynchronous setup", async () => {
  const input = pedarBytes(),
    p = openNovelAscii("pedar-asc-99", input, { source });
  input.fill(0);
  const c = await p;
  assert.equal((await c.read()).batch.rows, 2);
  await c.close();
});
test("finite stream stops without prefetching another recording and host source remains owned", async () => {
  const raw = pedarBytes(),
    requests = [],
    d = createHealthApi({
      d: novelAsciiDevice(
        "pedar-asc-99",
        { pressure: true },
        {
          source,
          batchRows: 1,
          chunkBytes: 43,
          open: () => ({
            size: raw.length,
            async read(o, n) {
              requests.push(n);
              return raw.slice(o, o + n);
            },
          }),
        },
      ),
    }).device("d");
  await d.start({});
  let count = 0;
  for await (const r of d.stream("pressure")) {
    assert.equal(r.status, "ok");
    count++;
  }
  assert.equal(count, 2);
  assert.ok(requests.every((n) => n <= 43));
  await d.disconnect();
  assert.deepEqual(d.api.lastCloseResult, {
    forced: false,
    hostSourceClosed: false,
  });
});
