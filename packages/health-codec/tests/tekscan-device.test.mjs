import test from "node:test";
import assert from "node:assert/strict";
import {
  openTekscanMovie,
  tekscanMovieDevice,
  validateTekscanMovieOptions,
  TekscanError,
} from "../dist/files/tekscan.js";
import { createHealthApi } from "../dist/api/index.js";
import { source, expected, movie, bytes } from "./fixtures/tekscan.mjs";
async function fixture(text = movie()) {
  const c = await openTekscanMovie(bytes(text), { source, expected });
  let reads = 0,
    closes = 0;
  return {
    connection: {
      source: c.source,
      get closed() {
        return c.closed;
      },
      metadata: () => c.metadata(),
      async read() {
        reads++;
        return c.read();
      },
      async close() {
        closes++;
        return c.close();
      },
      nativeMarker: () => 17,
    },
    reads: () => reads,
    closes: () => closes,
  };
}
const handle = (
  f,
  mapping = { activity: true, profile: true, pressure: { unit: "PSI" } },
) =>
  createHealthApi({
    foot: tekscanMovieDevice(mapping, { connect: () => f.connection }),
  }).device("foot");
test("profile does not advance frames;common pressure/activity keep native references and stop at EOF", async () => {
  const f = await fixture(),
    d = handle(f);
  await d.start({});
  const p = await d.getProfile();
  assert.equal(p.status, "ok");
  assert.equal(p.data.profile, p.raw);
  assert.equal(f.reads(), 0);
  const r = await d.getPressure();
  assert.equal(r.status, "ok");
  assert.equal(r.data.pressure.frame, r.raw.frame);
  assert.equal(r.data.pressure.frame.cells[0], "B");
  assert.equal(r.data.pressure.unit, "PSI");
  assert.equal(d.api.connection().nativeMarker(), 17);
  const frames = [];
  for await (const r of d.stream("activity")) {
    assert.equal(r.status, "ok");
    assert.equal(r.data.activity, r.raw);
    frames.push(r.raw.frame.number);
  }
  assert.deepEqual(frames, [2]);
  assert.equal(f.reads(), 2);
  assert.equal((await d.getProfile()).status, "ok");
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(f.reads(), 2);
  await d.disconnect();
  assert.equal(f.closes(), 1);
});
test("raw counts stay activity-only;pressure unit mismatch closes before frame reads", async () => {
  const f = await fixture(movie().replace("UNITS PSI", "UNITS raw")),
    d = handle(f, { activity: true, profile: true });
  await d.start({});
  assert.equal((await d.getPressure()).status, "unsupported");
  assert.equal((await d.getActivity()).raw.header.unit, "raw");
  await d.disconnect();
  const g = await fixture(movie().replace("UNITS PSI", "UNITS raw")),
    e = handle(g);
  await assert.rejects(e.start({}));
  assert.equal(g.reads(), 0);
  assert.equal(g.closes(), 1);
});
test("common EOF does not turn into repeated empty polling", async () => {
  const f = await fixture(),
    d = handle(f);
  await d.start({});
  await d.getActivity();
  await d.getActivity();
  const before = f.reads();
  assert.equal((await d.getActivity()).status, "source-error");
  assert.equal(f.reads(), before + 1);
  assert.equal(f.closes(), 1);
  await d.disconnect();
  assert.equal(f.closes(), 1);
});
test("mapping snapshots are data-only and cannot gain or retarget getters after construction", async () => {
  const f = await fixture(),
    mapping = { pressure: { unit: "PSI" } },
    d = handle(f, mapping);
  mapping.pressure.unit = "KPa";
  mapping.activity = true;
  await d.start({});
  assert.equal((await d.getPressure()).data.pressure.unit, "PSI");
  assert.equal((await d.getActivity()).status, "unsupported");
  await d.disconnect();
  let calls = 0;
  assert.throws(() =>
    tekscanMovieDevice(
      {
        get activity() {
          calls++;
          return true;
        },
      },
      { connect: () => f.connection },
    ),
  );
  assert.equal(calls, 0);
  for (const m of [
    {},
    { pressure: { unit: "raw" } },
    { other: true },
    { activity: false },
  ])
    assert.throws(() => tekscanMovieDevice(m, { connect: () => f.connection }));
});
test("late connector readiness is fenced and its native connection is closed", async () => {
  const f = await fixture();
  let release;
  const d = createHealthApi({
      foot: tekscanMovieDevice(
        { activity: true },
        {
          connect: () =>
            new Promise((r) => {
              release = r;
            }),
        },
      ),
    }).device("foot"),
    opening = d.start({}),
    failed = assert.rejects(opening);
  await new Promise((r) => setTimeout(r, 0));
  await d.disconnect();
  release(f.connection);
  await failed;
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(f.closes(), 1);
  assert.throws(() => d.api.connection());
});
test("source/header drift is fenced while equivalent cloned metadata remains usable", async () => {
  const f = await fixture(),
    original = f.connection.read;
  f.connection.read = async () => {
    const r = await original();
    return { ...r, source: { ...r.source, targetUserId: "other" } };
  };
  const d = handle(f);
  await d.start({});
  assert.equal((await d.getActivity()).status, "source-error");
  assert.equal(f.closes(), 1);
  for (const field of ["unit", "hardware", "rows"]) {
    const f = await fixture(),
      original = f.connection.read;
    f.connection.read = async () => {
      const r = await original();
      return {
        ...r,
        header: { ...r.header, [field]: field === "rows" ? 99 : "changed" },
      };
    };
    const d = handle(f);
    await d.start({});
    assert.equal((await d.getActivity()).status, "source-error");
    assert.equal(f.closes(), 1);
  }
  const g = await fixture(),
    read = g.connection.read;
  g.connection.read = async () => {
    const r = await read();
    return { ...r, header: structuredClone(r.header) };
  };
  const e = handle(g);
  await e.start({});
  assert.equal((await e.getPressure()).status, "ok");
  await e.disconnect();
});
test("configuration snapshots and bounds are validated without any file I/O", () => {
  const input = { source: { ...source }, expected: { ...expected } },
    s = validateTekscanMovieOptions(input);
  input.source.targetUserId = "changed";
  input.expected.version = "changed";
  assert.equal(s.source.targetUserId, source.targetUserId);
  assert.equal(s.expected.version, expected.version);
  assert.ok(Object.isFrozen(s.expected));
  for (const more of [
    { maxCells: 1048577 },
    { maxBytes: 0 },
    { signal: {} },
    { unknown: true },
    { source: { ...source, deviceId: "x".repeat(257) } },
  ])
    assert.throws(
      () => validateTekscanMovieOptions({ ...input, ...more }),
      (e) => e instanceof TekscanError,
    );
});
