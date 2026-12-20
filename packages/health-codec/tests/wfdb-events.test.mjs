import test from "node:test";
import assert from "node:assert/strict";
import { openWfdbAnnotations, WfdbError } from "../dist/files/wfdb.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
import {
  createHealthApi,
  healthReady,
  healthReading,
} from "../dist/api/index.js";
import { cat, annWord, annSkip, aux, aha } from "./fixtures/wfdb.mjs";
const error = (code) => (e) => e instanceof WfdbError && e.code === code;
test("canonical events use the existing common getter envelope and standard projection", async () => {
  const reader = openWfdbAnnotations(cat(annWord(1, 7), annWord(0)), {
    format: "wfdb",
    clockId: "selected-source",
  });
  const api = createHealthApi({
    file: {
      id: "annotations",
      transport: "file",
      async setup() {
        return healthReady(reader);
      },
      async getEvents(_request, ctx) {
        const b = await ctx.session.read();
        return healthReading(b.data.events, b.raw, { events: b.data.events });
      },
      async disconnect(ctx) {
        await ctx.session.close();
      },
    },
  });
  try {
    const file = await api.start("file"),
      result = await file.getEvents();
    assert.equal(result.status, "ok");
    assert.equal(result.data.events[0].clock.index, 7n);
    assert.strictEqual(result.standard.events, result.data.events);
    assert.equal(result.raw[0].sample, 7n);
    assert.deepEqual(decodeHealthWire(encodeHealthWire(result)), result);
  } finally {
    await api.close();
  }
});
test("all external annotation encodings produce one data/raw event batch without duplicate aliases", async () => {
  for (const format of ["wfdb", "aha-wfdb", "aha-distribution"]) {
    const bytes =
      format === "wfdb"
        ? cat(annWord(1, 7), annWord(0))
        : cat(aha({ time: 7 }), Uint8Array.of(255));
    const c = openWfdbAnnotations(bytes, {
      format,
      clockId: "record/annotator",
    });
    try {
      const b = await c.read();
      assert.deepEqual(Object.keys(b).sort(), ["data", "done", "raw"]);
      assert.equal("events" in b, false);
      assert.equal(b.data.events.length, 1);
      assert.equal(b.raw.length, 2);
      assert.equal(b.done, true);
      const e = b.data.events[0];
      assert.equal(e.clock.clockId, "record/annotator");
      assert.equal(e.code.system, format === "wfdb" ? "wfdb" : "aha");
      assert.equal(
        format === "aha-distribution" ? e.clock.value : e.clock.index,
        7n,
      );
      assert.ok(Object.isFrozen(b.data.events));
    } finally {
      await c.close();
    }
  }
});
test("native sample and segment-millisecond clocks remain distinct in the shared clock type", async () => {
  const source = cat(aha({ time: -123 }), Uint8Array.of(255)),
    tape = openWfdbAnnotations(source, {
      format: "aha-distribution",
      clockId: "segment",
    }),
    native = openWfdbAnnotations(source, {
      format: "aha-wfdb",
      clockId: "record",
      sampleRateHz: 500,
    });
  try {
    const t = (await tape.read()).data.events[0],
      n = (await native.read()).data.events[0];
    assert.deepEqual(t.clock, {
      kind: "device",
      value: -123n,
      unit: "ms",
      clockId: "segment",
    });
    assert.deepEqual(n.clock, {
      kind: "sample",
      index: -123n,
      clockId: "record",
      sampleRateHz: 500,
    });
    assert.equal("channel" in t, false);
    assert.equal((await native.read()).raw.length, 0);
  } finally {
    await tape.close();
    await native.close();
  }
});
test("exact source counts,notes,code bytes and native fields remain authoritative under raw", async () => {
  const source = cat(
      aha({ code: "U", tail: [0, 42, 1, 0, 255, 3, 4, 5], unused: 19 }),
      Uint8Array.of(255),
    ),
    c = openWfdbAnnotations(source, { format: "aha-wfdb", clockId: "watch" });
  try {
    const b = await c.read();
    assert.deepEqual(b.data.events[0].code, { system: "aha", value: 85 });
    assert.equal(b.raw[0].nativeWfdbCode, 42);
    assert.equal(b.raw[0].subtype, 0);
    assert.equal(b.raw[0].unused, 19);
    assert.deepEqual(b.raw[0].raw, source.slice(0, 16));
  } finally {
    await c.close();
  }
});
test("source time-resolution notes populate canonical clocks without rewriting ticks", async () => {
  const source = cat(
      annWord(22),
      aux("## time resolution: 500"),
      annSkip(2147483647),
      annSkip(2147483647),
      annWord(5, 1),
      annWord(0),
    ),
    c = openWfdbAnnotations(source, { format: "wfdb", clockId: "ecg" });
  try {
    const b = await c.read();
    assert.equal(b.data.events[1].clock.index, 4294967295n);
    assert.equal(b.data.events[1].clock.sampleRateHz, 500);
    assert.equal(b.raw[0].auxiliary[0].latin1, "## time resolution: 500");
  } finally {
    await c.close();
  }
});
test("conflicting explicit/source annotation rates fail and the cursor remains failed", async () => {
  const source = cat(
      annWord(22),
      aux("## time resolution: 500"),
      annWord(1),
      annWord(0),
    ),
    c = openWfdbAnnotations(source, {
      format: "wfdb",
      clockId: "ecg",
      sampleRateHz: 250,
    });
  await assert.rejects(c.read(), error("ambiguous"));
  await assert.rejects(c.read(), error("ambiguous"));
  await c.close();
});
test("existing wire codec persists canonical events and native bytes without another storage format", async () => {
  const c = openWfdbAnnotations(
    cat(
      annSkip(2147483647),
      annSkip(2147483647),
      annWord(1, 1),
      aux("native"),
      annWord(0),
    ),
    { format: "wfdb", clockId: "file" },
  );
  try {
    const b = await c.read(),
      restored = decodeHealthWire(encodeHealthWire(b));
    assert.deepEqual(restored, b);
    assert.equal(typeof restored.data.events[0].clock.index, "bigint");
    assert.ok(restored.raw[0].raw instanceof Uint8Array);
  } finally {
    await c.close();
  }
});
test("bounded batches never lose native records and checked EOF is not an application event", async () => {
  const source = cat(
      ...Array.from({ length: 25 }, () => annWord(1, 1)),
      annWord(0),
    ),
    c = openWfdbAnnotations(source, {
      format: "wfdb",
      clockId: "file",
      maxReadBytes: 2200,
    });
  try {
    let events = 0,
      raw = 0,
      done = false;
    while (!done) {
      const b = await c.read({ limit: 4096 });
      assert.ok(b.raw.length <= 2);
      events += b.data.events.length;
      raw += b.raw.length;
      done = b.done;
    }
    assert.equal(events, 25);
    assert.equal(raw, 26);
    assert.deepEqual(await c.read(), {
      data: { events: [] },
      raw: [],
      done: true,
    });
  } finally {
    await c.close();
  }
});
test("one pending operation and early close fence delayed source results", async () => {
  const source = cat(annWord(1), annWord(0));
  let resolve;
  const c = openWfdbAnnotations(
      {
        size: source.length,
        read() {
          return new Promise((r) => (resolve = r));
        },
      },
      { format: "wfdb", clockId: "file" },
    ),
    p = c.read();
  await assert.rejects(c.read(), error("busy"));
  await c.close();
  await assert.rejects(p, error("closed"));
  resolve(source);
  await new Promise((r) => setImmediate(r));
  assert.equal(c.closed, true);
});
test("per-read cancellation reaches source readers and closes the canonical cursor", async () => {
  let observed;
  const c = openWfdbAnnotations(
      {
        size: 4,
        read(_at, _n, signal) {
          observed = signal;
          return new Promise(() => {});
        },
      },
      { format: "wfdb", clockId: "file" },
    ),
    a = new AbortController(),
    p = c.read({ signal: a.signal });
  a.abort();
  await assert.rejects(p, error("aborted"));
  assert.equal(observed.aborted, true);
  assert.equal(c.closed, true);
});
test("per-read deadlines bound uncooperative sources without an idle timer", async () => {
  const c = openWfdbAnnotations(
    {
      size: 4,
      read() {
        return new Promise(() => {});
      },
    },
    { format: "wfdb", clockId: "file", timeoutMs: 20 },
  );
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(c.closed, false);
  await assert.rejects(c.read(), error("timeout"));
  assert.equal(c.closed, true);
});
test("malformed source never becomes a later successful end batch", async () => {
  const c = openWfdbAnnotations(annWord(1), {
    format: "wfdb",
    clockId: "file",
  });
  await assert.rejects(c.read(), error("truncated"));
  await assert.rejects(c.read(), error("truncated"));
  await c.close();
});
test("format,clock,rate,request and batch limits are validated", async () => {
  for (const options of [
    { format: "auto", clockId: "x" },
    { format: "wfdb", clockId: "" },
    { format: "wfdb", clockId: "\n" },
    { format: "wfdb", clockId: "x", sampleRateHz: 0 },
  ])
    assert.throws(
      () => openWfdbAnnotations(Uint8Array.of(0, 0), options),
      error("input"),
    );
  const c = openWfdbAnnotations(cat(annWord(1), annWord(0)), {
    format: "wfdb",
    clockId: "x",
    maxReadBytes: 1,
  });
  await assert.rejects(c.read({ limit: 0 }), error("input"));
  await assert.rejects(c.read(), error("bounds"));
  await c.close();
});
