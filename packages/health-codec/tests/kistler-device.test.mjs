import test from "node:test";
import assert from "node:assert/strict";
import {
  openKistlerDat,
  kistlerDatDevice,
  KistlerError,
} from "../dist/files/kistler.js";
import { createHealthApi } from "../dist/api/index.js";
import { dat, options } from "./fixtures/kistler.mjs";
async function fixture() {
  const c = await openKistlerDat(dat(), { ...options, batchRows: 1 });
  let reads = 0,
    closes = 0;
  return {
    connection: {
      ...c,
      get closed() {
        return c.closed;
      },
      read: async () => {
        reads++;
        return c.read();
      },
      close: async () => {
        closes++;
        return c.close();
      },
      nativeLog: () => ({ profile: c.metadata().profile }),
    },
    reads: () => reads,
    closes: () => closes,
  };
}
const handle = (f, m = { activity: true, profile: true }) =>
  createHealthApi({
    plate: kistlerDatDevice(m, { connect: () => f.connection }),
  }).device("plate");
test("registration is inert,profile consumes no samples and concrete native tools remain available", async () => {
  const f = await fixture();
  let opens = 0;
  const d = createHealthApi({
    plate: kistlerDatDevice(
      { activity: true, profile: true },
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
    assert.equal((await d.getProfile()).data.profile.marker, 2);
    assert.equal(f.reads(), 0);
    assert.equal(d.api.connection().nativeLog().profile, options.profile);
    assert.equal((await d.getActivity()).data.activity.rowStart, 0);
  } finally {
    await d.disconnect();
  }
  assert.equal(f.closes(), 1);
});
test("explicit-unit force/torque projections share full native planar arrays,ranges and header", async () => {
  const f = await fixture(),
    d = handle(f, {
      force: [{ channel: 4, unit: "lbf", axis: "partial-z" }],
      torque: [{ channel: 5, unit: "lbf*in" }],
    });
  await d.start({});
  try {
    const f = await d.getForce();
    assert.equal(f.status, "ok");
    assert.equal(f.data.force.values, f.raw.values);
    assert.equal(f.data.force.finite, f.raw.finite);
    assert.equal(f.data.force.ranges, f.raw.ranges);
    assert.equal(f.data.force.header, f.raw.header);
    assert.equal(f.data.force.stride, 1);
    assert.equal(f.data.force.layout, "channel-major");
    assert.equal(f.data.force.channels[0].unit, "lbf");
    assert.equal(f.data.force.values[4 * f.data.force.stride], 400.25);
    assert.equal((await d.getTorque()).data.torque.values[5], 501.25);
  } finally {
    await d.disconnect();
  }
});
test("finite stream completes without idle pulls or fabricated EOF readings", async () => {
  const f = await fixture(),
    d = handle(f);
  await d.start({});
  try {
    let n = 0;
    for await (const r of d.stream("activity")) {
      assert.equal(r.data.activity, r.raw);
      n++;
    }
    assert.equal(n, 3);
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(f.reads(), 3);
    assert.equal((await d.getActivity()).status, "source-error");
  } finally {
    await d.disconnect();
  }
});
test("early iterator return releases cursor and leaves native connection available", async () => {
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
  } finally {
    await d.disconnect();
  }
});
test("mappings are dense,data-only snapshots with explicit units,unique valid channels", async () => {
  for (const m of [
    {},
    { profile: false },
    { force: [] },
    { force: [{ channel: 8, unit: "N" }] },
    { force: [{ channel: 0, unit: "V" }] },
    {
      force: [
        { channel: 0, unit: "N" },
        { channel: 0, unit: "N" },
      ],
    },
    {
      force: [{ channel: 0, unit: "N" }],
      torque: [{ channel: 0, unit: "N*m" }],
    },
    { force: [{ channel: 0, unit: "N", axis: "\n" }] },
    { force: new Array(1) },
  ])
    assert.throws(
      () =>
        kistlerDatDevice(m, {
          connect: () => {
            throw Error();
          },
        }),
      KistlerError,
    );
  let touched = false;
  assert.throws(
    () =>
      kistlerDatDevice(
        {
          force: [
            {
              get channel() {
                touched = true;
                return 0;
              },
              unit: "N",
            },
          ],
        },
        { connect: () => {} },
      ),
    KistlerError,
  );
  assert.equal(touched, false);
  const f = await fixture(),
    channel = { channel: 4, unit: "N" },
    d = handle(f, { force: [channel] });
  channel.channel = 99;
  await d.start({});
  try {
    assert.equal((await d.getForce()).data.force.channels[0].channel, 4);
  } finally {
    await d.disconnect();
  }
});
test("all expected metadata must match canonical raw bytes before readiness", async () => {
  for (const mutate of [
    (h) => delete h.generalWord8,
    (h) => h.device.scaleValues.pop(),
    (h) => h.sampleCount++,
    (h) => (h.device.strings[0] = "other"),
    (h) => h.device.outputValue++,
  ]) {
    const f = await fixture(),
      h = structuredClone(f.connection.metadata());
    mutate(h);
    f.connection.metadata = () => h;
    const d = handle(f);
    await assert.rejects(d.start({}));
    assert.equal(f.closes(), 1);
    assert.equal(f.reads(), 0);
  }
});
test("source,critical header,progress,shape,completion and typed-buffer drift fail before exposure", async () => {
  for (const mutate of [
    (r) => (r.source = { ...r.source, targetUserId: "other" }),
    (r) => (r.header = { ...r.header, sampleRate: 101 }),
    (r) => r.rowStart++,
    (r) => (r.shape = [1, 8]),
    (r) => (r.layout = "row-major"),
    (r) => (r.done = true),
    (r) => (r.values = r.values.slice(1)),
    (r) => (r.finite = r.finite.slice(1)),
    (r) => (r.raw = r.raw.slice(1)),
    (r) => (r.values = new Float32Array(new SharedArrayBuffer(32))),
    (r) => (r.raw = new Uint8Array(new ArrayBuffer(16777217), 0, 32)),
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
});
test("every planar file-range descriptor is fenced against channel,offset,length and packing drift", async () => {
  for (const mutate of [
    (r) => (r.ranges = []),
    (r) => (r.ranges[2].channel = 3),
    (r) => r.ranges[2].fileOffset++,
    (r) => r.ranges[2].length++,
    (r) => r.ranges[2].batchByteOffset++,
  ]) {
    const f = await fixture(),
      read = f.connection.read;
    f.connection.read = async () => {
      const r = await read();
      r.ranges = structuredClone(r.ranges);
      mutate(r);
      return r;
    };
    const d = handle(f);
    await d.start({});
    assert.equal((await d.getActivity()).status, "source-error");
    await d.disconnect();
    assert.equal(f.closes(), 1);
  }
});
test("native reads share the common cursor;unexpected early EOF closes instead of polling", async () => {
  const f = await fixture(),
    d = handle(f);
  await d.start({});
  await d.api.connection().read();
  assert.equal((await d.getActivity()).status, "source-error");
  await d.disconnect();
  const g = await fixture();
  g.connection.read = async () => null;
  const e = handle(g);
  await e.start({});
  assert.equal((await e.getActivity()).status, "source-error");
  await e.disconnect();
  assert.equal(g.closes(), 1);
});
test("late connection is fenced and closed after canceled setup", async () => {
  const f = await fixture();
  let release;
  const d = createHealthApi({
      plate: kistlerDatDevice(
        { activity: true },
        { connect: () => new Promise((r) => (release = r)) },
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
