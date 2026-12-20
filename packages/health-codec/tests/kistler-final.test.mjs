import test from "node:test";
import assert from "node:assert/strict";
import { openKistlerDat, kistlerDatDevice } from "../dist/files/kistler.js";
import { createHealthApi } from "../dist/api/index.js";
import { dat, options } from "./fixtures/kistler.mjs";
const handle = (c) =>
  createHealthApi({
    plate: kistlerDatDevice(
      { profile: true, force: [{ channel: 4, unit: "N" }] },
      { connect: () => c },
    ),
  }).device("plate");
test("critical identity has bounded fixed slots and never invokes custom string iterators", async () => {
  for (const oversized of [false, true]) {
    const c = await openKistlerDat(dat(), options),
      read = c.read;
    let invoked = false;
    const d = handle({
      ...c,
      get closed() {
        return c.closed;
      },
      read: async () => {
        const r = await read(),
          strings = [...r.header.device.strings];
        if (oversized) strings.length = 1000000;
        strings[Symbol.iterator] = () => {
          invoked = true;
          throw Error("must not iterate");
        };
        return {
          ...r,
          header: { ...r.header, device: { ...r.header.device, strings } },
        };
      },
    });
    await d.start({});
    try {
      assert.equal(
        (await d.getForce()).status,
        oversized ? "source-error" : "ok",
      );
      assert.equal(invoked, false);
    } finally {
      await d.disconnect();
    }
  }
});
test("short final batches change planar stride without copies or channel mixing", async () => {
  const c = await openKistlerDat(dat(), { ...options, batchRows: 2 }),
    d = handle(c);
  await d.start({});
  try {
    const first = await d.getForce(),
      last = await d.getForce();
    assert.equal(first.data.force.stride, 2);
    assert.equal(last.data.force.stride, 1);
    for (const r of [first, last]) {
      const s = r.data.force;
      assert.equal(s.values, r.raw.values);
      assert.equal(s.ranges, r.raw.ranges);
      assert.equal(
        s.values[s.channels[0].channel * s.stride],
        400.25 + r.raw.rowStart,
      );
    }
    assert.equal(last.raw.done, true);
    assert.equal(last.raw.rowStart, 2);
  } finally {
    await d.disconnect();
  }
});
test("4096 structural common batches share native arrays and header with exact planar ranges,no idle pulls", async () => {
  const reader = await openKistlerDat(dat({ rows: 4096 }), {
      ...options,
      batchRows: 1,
    }),
    header = reader.metadata(),
    sample = await reader.read();
  await reader.close();
  let pulls = 0,
    closes = 0;
  const c = {
    source: sample.source,
    get closed() {
      return closes > 0;
    },
    metadata: () => header,
    read: async () => {
      const row = pulls++;
      if (row === 4096) return null;
      return {
        ...sample,
        rowStart: row,
        done: row === 4095,
        ranges: sample.ranges.map((r, ch) => ({
          ...r,
          fileOffset: header.dataOffset + (ch * 4096 + row) * 4,
        })),
      };
    },
    close: async () => {
      closes++;
      return { forced: false };
    },
  };
  const d = handle(c);
  await d.start({});
  try {
    await d.getProfile();
    assert.equal(pulls, 0);
    let n = 0;
    for await (const r of d.stream("force")) {
      assert.equal(r.raw.rowStart, n++);
      assert.equal(r.raw.header, header);
      assert.equal(r.data.force.values, sample.values);
      assert.equal(r.data.force.finite, sample.finite);
      assert.equal(r.data.force.ranges, r.raw.ranges);
    }
    assert.equal(n, 4096);
    assert.equal(pulls, 4096);
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(pulls, 4096);
  } finally {
    await d.disconnect();
  }
  assert.equal(closes, 1);
});
