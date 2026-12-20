import test from "node:test";
import assert from "node:assert/strict";
import { openAmtiBsf, amtiBsfDevice, AmtiError } from "../dist/files/amti.js";
import { createHealthApi } from "../dist/api/index.js";
import { bsf, options } from "./fixtures/amti.mjs";
async function fixture() {
  const file = await openAmtiBsf(bsf(), { ...options, batchRows: 1 });
  let reads = 0,
    closes = 0;
  return {
    connection: {
      ...file,
      source: file.source,
      get closed() {
        return file.closed;
      },
      async read() {
        reads++;
        return file.read();
      },
      async close() {
        closes++;
        return file.close();
      },
      nativeLog: () => ({ version: 105 }),
    },
    reads: () => reads,
    closes: () => closes,
  };
}
const handle = (f, mapping = { activity: true, profile: true }) =>
  createHealthApi({
    plate: amtiBsfDevice(mapping, { connect: () => f.connection }),
  }).device("plate");
test("common registration is inert and profile/native hints do not advance the file cursor", async () => {
  const f = await fixture();
  let opens = 0;
  const d = createHealthApi({
    plate: amtiBsfDevice(
      { profile: true, activity: true },
      {
        connect: () => {
          opens++;
          return f.connection;
        },
      },
    ),
  }).device("plate");
  assert.equal(opens, 0);
  await d.start({});
  try {
    assert.equal((await d.getProfile()).data.profile.version, 105);
    assert.equal(f.reads(), 0);
    assert.equal(d.api.connection().nativeLog().version, 105);
    assert.equal((await d.getActivity()).raw.rowStart, 0);
  } finally {
    await d.disconnect();
  }
  assert.equal(f.closes(), 1);
});
test("force and torque retain shared native matrices with explicit strided column semantics", async () => {
  const f = await fixture(),
    d = handle(f, {
      profile: true,
      force: [{ column: 4, unit: "lbf", axis: "z" }],
      torque: [{ column: 5, unit: "lbf*in", axis: "x" }],
    });
  await d.start({});
  try {
    const a = await d.getForce();
    assert.equal(a.status, "ok");
    assert.equal(a.data.force.values, a.raw.values);
    assert.equal(a.data.force.finite, a.raw.finite);
    assert.equal(a.data.force.header, a.raw.header);
    assert.equal(a.data.force.channels[0].unit, "lbf");
    assert.equal(a.raw.header.main.units, 1);
    assert.equal(a.data.force.stride, 6);
    assert.equal(a.data.force.values[a.data.force.channels[0].column], 4.125);
    const b = await d.getTorque();
    assert.equal(b.raw.rowStart, 1);
    assert.equal(b.data.torque.values[5], 11.125);
    assert.equal(f.reads(), 2);
  } finally {
    await d.disconnect();
  }
});
test("finite streams stop after declared batches without idle polling", async () => {
  const f = await fixture(),
    d = handle(f);
  await d.start({});
  let n = 0;
  try {
    for await (const r of d.stream("activity")) {
      assert.equal(r.data.activity, r.raw);
      n++;
    }
    assert.equal(n, 3);
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(f.reads(), 3);
  } finally {
    await d.disconnect();
  }
});
test("returning a stream releases the reader while keeping native access open", async () => {
  const f = await fixture(),
    d = handle(f);
  await d.start({});
  try {
    for await (const r of d.stream("activity")) {
      assert.equal(r.raw.rowStart, 0);
      break;
    }
    assert.equal(f.closes(), 0);
    assert.equal((await d.getActivity()).raw.rowStart, 1);
    assert.equal((await d.getProfile()).data.profile.version, 105);
  } finally {
    await d.disconnect();
  }
});
test("mapping snapshots are data-only,unit-specific and reject ambiguous or unsupported columns", async () => {
  for (const m of [
    {},
    { force: [] },
    { force: [{ column: 0, unit: "volt" }] },
    { torque: [{ column: 1, unit: "N" }] },
    {
      force: [
        { column: 0, unit: "N" },
        { column: 0, unit: "N" },
      ],
    },
    { force: [{ column: 0, unit: "N" }], torque: [{ column: 0, unit: "N*m" }] },
    { force: [{ column: -1, unit: "N" }] },
  ])
    assert.throws(
      () =>
        amtiBsfDevice(m, {
          connect: () => {
            throw Error("should not open");
          },
        }),
      AmtiError,
    );
  const f = await fixture(),
    binding = { column: 4, unit: "N" },
    m = { force: [binding] },
    d = handle(f, m);
  binding.column = 100;
  await d.start({});
  try {
    assert.equal((await d.getForce()).data.force.channels[0].column, 4);
  } finally {
    await d.disconnect();
  }
  let touched = false;
  assert.throws(
    () =>
      amtiBsfDevice(
        {
          force: [
            {
              get column() {
                touched = true;
                return 0;
              },
              unit: "N",
            },
          ],
        },
        { connect: () => {} },
      ),
    AmtiError,
  );
  assert.equal(touched, false);
});
test("column bounds are checked after native metadata before common readiness", async () => {
  const f = await fixture(),
    d = handle(f, { force: [{ column: 6, unit: "N" }] });
  await assert.rejects(d.start({}));
  assert.equal(f.closes(), 1);
  assert.equal(f.connection.closed, true);
});
test("source/header/progress/geometry drift from a custom connector closes before exposure", async () => {
  for (const mutate of [
    (r) => (r.source = { ...r.source, targetUserId: "other" }),
    (r) => (r.header = { ...r.header, channels: 7 }),
    (r) => (r.rowStart = 1),
    (r) => (r.shape = [2, 3]),
    (r) => (r.done = true),
    (r) => (r.values = r.values.slice(1)),
    (r) => (r.finite = r.finite.slice(1)),
    (r) => (r.raw = r.raw.slice(1)),
  ]) {
    const f = await fixture(),
      read = f.connection.read;
    f.connection.read = async () => {
      const r = await read();
      mutate(r);
      return r;
    };
    const d = handle(f);
    await d.start({});
    assert.equal((await d.getActivity()).status, "source-error");
    await d.disconnect();
    assert.equal(f.closes(), 1);
  }
  const f = await fixture(),
    read = f.connection.read;
  f.connection.read = async () => {
    const r = await read();
    return { ...r, header: structuredClone(r.header) };
  };
  const d = handle(f);
  await d.start({});
  try {
    assert.equal((await d.getActivity()).status, "ok");
  } finally {
    await d.disconnect();
  }
});
test("late connector setup is fenced and the late native file is closed", async () => {
  const f = await fixture();
  let release;
  const d = createHealthApi({
      plate: amtiBsfDevice(
        { activity: true },
        {
          connect: () =>
            new Promise((r) => {
              release = r;
            }),
        },
      ),
    }).device("plate"),
    opening = d.start({}),
    rejected = assert.rejects(opening);
  await new Promise((r) => setTimeout(r, 0));
  await d.disconnect();
  release(f.connection);
  await rejected;
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(f.closes(), 1);
  assert.throws(() => d.api.connection());
});
