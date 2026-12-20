import test from "node:test";
import assert from "node:assert/strict";
import { openTekscanMovie, TekscanError } from "../dist/files/tekscan.js";
import { source, expected, movie, bytes } from "./fixtures/tekscan.mjs";
const open = (text = movie(), extra = {}) =>
  openTekscanMovie(bytes(text), { source, expected, ...extra });
test("original matrix geometry,units,B/blank/status/nonfinite values and frame fields survive without rotation or conversion", async () => {
  const c = await open();
  try {
    const h = c.metadata();
    assert.equal(h.unit, "PSI");
    assert.equal(h.rows, 2);
    assert.equal(h.columns, 3);
    assert.ok(h.rawLines.includes("MIRROR_ROW 1"));
    assert.ok(h.rawLines.includes("Original synthetic comment"));
    assert.equal(
      h.fields.find((f) => f.key === "ROW_SPACING").value,
      "5.08 mm",
    );
    const a = await c.read();
    assert.equal(a.source.targetUserId, source.targetUserId);
    assert.deepEqual(a.frame.shape, [2, 3]);
    assert.equal(a.frame.cells[0], "B");
    assert.equal(a.frame.cells[1], 0);
    assert.ok(Object.is(a.frame.cells[2], -0));
    assert.equal(a.frame.cells[3], 1.25);
    assert.ok(Number.isNaN(a.frame.cells[4]));
    assert.equal(a.frame.cells[5], Infinity);
    assert.equal(a.frame.elapsedSeconds, 0);
    assert.equal(a.frame.headerFields[2], " local clock text");
    assert.equal(a.done, false);
    const b = await c.read();
    assert.equal(b.frame.cells[0], 9007199254740993n);
    assert.equal(b.frame.cells[1], -0.015);
    assert.equal(b.frame.cells[2], "");
    assert.equal(b.frame.cells[5], -Infinity);
    assert.equal(b.frame.elapsedSeconds, undefined);
    assert.equal(b.done, true);
    assert.equal(await c.read(), null);
    assert.equal(c.closed, false);
  } finally {
    assert.deepEqual(await c.close(), {
      forced: false,
      hostSourceClosed: false,
    });
  }
});
test("expected source declarations are copied before I/O and cannot be retargeted", async () => {
  const pins = { ...expected },
    pending = open(movie(), { expected: pins });
  pins.hardware = "other";
  const c = await pending;
  assert.equal(c.metadata().hardware, expected.hardware);
  assert.ok(Object.isFrozen(c.metadata()));
  assert.ok(Object.isFrozen(c.metadata().fields[0]));
  await c.close();
});
test("exact hardware,software and sensor ownership pins reject mismatch before a frame is exposed", async () => {
  for (const k of ["hardware", "version", "sensorType"])
    await assert.rejects(
      open(movie(), { expected: { ...expected, [k]: "other" } }),
      (e) => e instanceof TekscanError && e.code === "format",
    );
});
test("expected-pin accessors and unknown fields reject without executing user code", async () => {
  let calls = 0;
  await assert.rejects(
    open(movie(), {
      expected: {
        ...expected,
        get hardware() {
          calls++;
          return "other";
        },
      },
    }),
  );
  assert.equal(calls, 0);
  await assert.rejects(
    open(movie(), { expected: { ...expected, other: true } }),
  );
});
test("duplicate critical fields reject while duplicate unknown metadata remains ordered", async () => {
  await assert.rejects(open(movie({ extra: ["ROWS 2"] })));
  const c = await open(
    movie({
      extra: ["VENDOR_TAG first", "VENDOR_TAG second", "__proto__ opaque"],
    }),
  );
  assert.deepEqual(
    c
      .metadata()
      .fields.filter((f) => f.key === "VENDOR_TAG")
      .map((f) => f.value),
    ["first", "second"],
  );
  assert.ok(c.metadata().rawLines.includes("__proto__ opaque"));
  await c.close();
});
test("setup does not parse matrices and malformed body closes the owned cursor", async () => {
  const c = await open(movie().replace("B,0,-0", "1,2"));
  assert.equal(c.closed, false);
  await assert.rejects(c.read(), (e) => e.code === "format");
  assert.equal(c.closed, true);
});
test("declared bounds reject huge geometry,frame range,header and token sizes", async () => {
  await assert.rejects(
    open(movie({ rows: 4096, columns: 4096 })),
    (e) => e.code === "capacity",
  );
  await assert.rejects(
    open(movie({ end: 1000001 })),
    (e) => e.code === "capacity",
  );
  await assert.rejects(
    open(movie(), { maxHeaderBytes: 32 }),
    (e) => e.code === "capacity",
  );
  const c = await open(movie().replace("B,0,-0", "TOO-LONG,0,-0"), {
    maxTokenCodeUnits: 3,
  });
  await assert.rejects(c.read(), (e) => e.code === "capacity");
  const d = await open(movie(), { maxFrameBytes: 32 });
  await assert.rejects(d.read(), (e) => e.code === "capacity");
});
test("missing terminator,early terminator,frame gaps and trailing payload are not silently accepted", async () => {
  for (const text of [
    movie().replace(/@@\r\n$/, ""),
    movie().replace("Frame 2", "Frame 3"),
    movie() + "unexpected",
    movie({ end: 3 }),
  ]) {
    const c = await open(text);
    try {
      await assert.rejects(
        async () => {
          while (await c.read()) {}
        },
        (e) => e.code === "format",
      );
      assert.equal(c.closed, true);
    } finally {
      await c.close();
    }
  }
});
test("explicit time and units stay native;period does not create timestamps for missing frame fields", async () => {
  const c = await open(movie().replace("UNITS PSI", "UNITS raw"));
  const a = await c.read(),
    b = await c.read();
  assert.equal(a.header.unit, "raw");
  assert.equal(a.header.secondsPerFrame, 0.032);
  assert.equal(b.frame.elapsedSeconds, undefined);
  assert.ok(!("timestamp" in b.frame));
  await c.close();
});
test("unrecognized native cell tokens and exact spelling remain available", async () => {
  const c = await open(movie().replace("B,0,-0", " OFF ,0,+0.000"));
  const r = await c.read();
  assert.equal(r.frame.cells[0], " OFF ");
  assert.equal(r.frame.cells[2], 0);
  assert.equal(r.frame.rawRows[0], " OFF ,0,+0.000");
  await c.close();
});
test("BOM,CRLF and arbitrarily split UTF8 chunks preserve metadata", async () => {
  const c = await open("\uFEFF" + movie({ extra: ["VENDOR_TAG Zoë 東京"] }), {
    chunkBytes: 1,
  });
  assert.equal(
    c.metadata().fields.find((f) => f.key === "VENDOR_TAG").value,
    "Zoë 東京",
  );
  assert.equal((await c.read()).frame.number, 1);
  await c.close();
});
test("external random-access source is not closed and EOF adds no further I/O", async () => {
  const data = bytes(movie());
  let reads = 0,
    closed = 0;
  const c = await openTekscanMovie(
    {
      size: data.length,
      async read(at, n) {
        reads++;
        return data.slice(at, at + n);
      },
      close() {
        closed++;
      },
    },
    { source, expected, chunkBytes: 32 },
  );
  while (await c.read()) {}
  const before = reads;
  assert.equal(await c.read(), null);
  assert.equal(reads, before);
  await c.close();
  assert.equal(closed, 0);
});
test("deadline closes a stalled custom source and errors redact original data", async () => {
  const secret = "participant-private-test",
    c = openTekscanMovie(
      { size: 100, read: () => new Promise(() => {}) },
      { source, expected, timeoutMs: 5 },
    );
  await assert.rejects(
    c,
    (e) => e.code === "deadline" && !e.message.includes(secret),
  );
});
test("exclusive demand rejects overlapping reads without corrupting the first cursor", async () => {
  const c = await open();
  const first = c.read();
  await assert.rejects(c.read(), (e) => e.code === "busy");
  assert.equal((await first).frame.number, 1);
  assert.equal((await c.read()).frame.number, 2);
  await c.close();
});
test("explicit abort and late custom reads cannot expose an opened recording", async () => {
  const abort = new AbortController();
  let release;
  const opened = openTekscanMovie(
    {
      size: 100,
      read: () =>
        new Promise((r) => {
          release = r;
        }),
    },
    { source, expected, signal: abort.signal },
  );
  await new Promise((r) => setTimeout(r, 0));
  abort.abort();
  await assert.rejects(opened, (e) => e.code === "aborted");
  release(new Uint8Array(100));
});
