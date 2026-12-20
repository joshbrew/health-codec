import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  createRdaDecoder,
  connectRda,
  brainProductsDevice,
  rdaMicrovolts,
  rdaMarkerEvents,
  RdaError,
} from "../dist/local/brainproducts.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  source,
  cat,
  envelope,
  start,
  data,
  marker,
  stop,
  RdaTestPort,
} from "./fixtures/rda.mjs";
const vectors = JSON.parse(
  await readFile(
    new URL("./fixtures/rda-reference.json", import.meta.url),
    "utf8",
  ),
).int16Vectors;
const error = (code) => (e) => e instanceof RdaError && e.code === code;
const collect = (bytes, options = {}) => {
  const p = createRdaDecoder({ format: "int16", ...options }),
    out = [];
  p.feed(bytes, (x) => {
    out.push(x);
  });
  return { p, out };
};
test("independent Python signed16 vectors preserve all channel layouts, source scales, full markers and wrap", () => {
  for (const v of vectors) {
    const raw = Uint8Array.from(v.raw),
      { p, out } = collect(raw);
    assert.equal(createHash("sha256").update(raw).digest("hex"), v.sha256);
    assert.equal(p.format, "int16");
    assert(out[1].samples instanceof Int16Array);
    assert.equal(out[1].nativeType, 2);
    assert.equal(out[1].format, "int16");
    assert.deepEqual([...out[1].samples], v.samples);
    assert.deepEqual(
      rdaMicrovolts(out[1]).map((v) => [...v]),
      v.microvolts,
    );
    assert.equal(out[1].markers[1].position, 6);
    assert.equal(out[1].markers[1].points, 10);
    assert.equal(out[1].markers[1].channel, v.channels - 1);
    assert.deepEqual([...out[1].markers[1].raw.slice(-2)], [17, 34]);
    assert.equal(out[2].continuity.kind, "contiguous");
    p.finish();
    assert.equal(p.stats().allocatedBytes, 0);
  }
});
test("all65536 signed16 bit patterns decode and scale exactly without conversion to float32", () => {
  const samples = Array.from({ length: 65536 }, (_, i) => i - 32768),
    raw = cat(
      start({ names: ["Cz"], resolutions: [0.125] }),
      data({ format: "int16", channels: 1, samples, markers: [] }),
    ),
    { out } = collect(raw);
  assert.deepEqual([...out[1].samples], samples);
  assert.deepEqual(
    [...rdaMicrovolts(out[1])[0]],
    samples.map((v) => v / 8),
  );
  assert.equal(out[1].raw.length, 36 + 65536 * 2);
});
test("all split boundaries, one-byte fragments and credit-based coalesced suffixes retain native int16 records", () => {
  const raw = cat(
    start(),
    data({ format: "int16", samples: [-32768, 32767, -1, 0] }),
    stop(),
  );
  for (let cut = 1; cut < raw.length; cut++) {
    const p = createRdaDecoder({ format: "int16" }),
      out = [];
    p.feed(raw.subarray(0, cut), (x) => {
      out.push(x);
    });
    p.feed(raw.subarray(cut), (x) => {
      out.push(x);
    });
    assert.deepEqual([...out[1].samples], [-32768, 32767, -1, 0]);
    p.finish();
  }
  const p = createRdaDecoder({ format: "int16" }),
    out = [];
  for (const byte of raw)
    p.feed(Uint8Array.of(byte), (x) => {
      out.push(x);
    });
  assert.equal(out.length, 3);
  const q = createRdaDecoder({ format: "int16" }),
    n = q.feed(raw, () => false);
  assert.equal(n, start().length);
  const rest = [];
  q.feed(raw.subarray(n), (x) => {
    rest.push(x);
  });
  assert.equal(rest[0].markers[0].description, "S  1");
});
test("selected format is pinned for the lifetime and cannot silently change across Start or mixed data", () => {
  assert.throws(() => createRdaDecoder({ format: "auto" }), error("input"));
  for (const selected of ["int16", "float32"]) {
    const other = selected === "int16" ? "float32" : "int16",
      p = createRdaDecoder({ format: selected });
    p.feed(start(), () => {});
    assert.throws(
      () => p.feed(data({ format: other }), () => {}),
      error("unsupported"),
    );
    assert.equal(p.stats().closed, true);
    assert.equal(p.stats().allocatedBytes, 0);
  }
  assert.throws(
    () =>
      collect(cat(start(), data({ format: "int16" }), stop(), start(), data())),
    error("unsupported"),
  );
  const option = { format: "int16" },
    p = createRdaDecoder(option),
    out = [];
  option.format = "float32";
  p.feed(cat(start(), data({ format: "int16" })), (x) => {
    out.push(x);
  });
  assert(out[1].samples instanceof Int16Array);
});
test("int16 sample byte counts, marker boundaries, truncation and shared budgets fail visibly", () => {
  for (const raw of [
    data({ format: "int16", markers: [marker({ channel: 2 })] }),
    data({ format: "int16", markers: [marker({ position: 2 })] }),
  ])
    assert.throws(() => collect(cat(start(), raw)), error("format"));
  const wrong = data({ format: "int16" });
  new DataView(wrong.buffer).setUint32(28, 3, true);
  assert.throws(() => collect(cat(start(), wrong)), error("format"));
  for (const o of [{ maxSampleValues: 3 }, { maxPoints: 1 }, { maxMarkers: 0 }])
    assert.throws(
      () => collect(cat(start(), data({ format: "int16" })), o),
      error("capacity"),
    );
  const p = createRdaDecoder({ format: "int16" });
  p.feed(cat(start(), data({ format: "int16" }).slice(0, -1)), () => {});
  assert.throws(() => p.finish(), error("format"));
  assert.equal(p.stats().allocatedBytes, 0);
});
test("common int16 EEG/events and native tools preserve signed values, owner and block-local marker clocks", async () => {
  const port = new RdaTestPort([
      cat(
        start(),
        data({ format: "int16", samples: [-32768, 32767, -1, 0] }),
        data({ format: "int16", block: 11 }),
      ),
    ]),
    board = createHealthApi({
      board: brainProductsDevice({
        format: "int16",
        source,
        openPort: () => port,
      }),
    }).device("board");
  await board.start({});
  assert.equal(board.api.connection().format, "int16");
  const eeg = await board.getEeg();
  assert.equal(eeg.status, "ok");
  assert(eeg.data.eeg.samples instanceof Int16Array);
  assert.deepEqual([...eeg.data.eeg.samples], [-32768, 32767, -1, 0]);
  assert.equal(eeg.raw.source.targetUserId, source.targetUserId);
  assert.equal(rdaMarkerEvents(eeg.raw)[0].clock.kind, "sample");
  const events = await board.getEvents();
  assert.equal(events.status, "ok");
  assert.equal(events.data.events[0].code.value, "Stimulus");
  assert(events.raw.packet.samples instanceof Int16Array);
  await board.disconnect();
  assert.equal(board.api.lastCloseResult.nativeAcquisitionStopped, false);
});
test("offset Buffer input, odd byte marker strings and returned array mutation cannot corrupt subsequent packets", () => {
  const all = Buffer.from(
      cat(
        Uint8Array.of(9, 9, 9),
        start(),
        data({
          format: "int16",
          samples: [-1, 2, 3, 4],
          markers: [marker({ type: "X", description: "" })],
        }),
        data({ format: "int16", block: 11 }),
      ),
    ),
    raw = all.subarray(3),
    p = createRdaDecoder({ format: "int16" }),
    out = [];
  let at = p.feed(raw, (x) => {
    out.push(x);
    return false;
  });
  at += p.feed(raw.subarray(at), (x) => {
    out.push(x);
    return false;
  });
  out[1].samples.fill(123);
  out[1].raw.fill(0);
  p.feed(raw.subarray(at), (x) => {
    out.push(x);
  });
  all.fill(0);
  assert.deepEqual([...out[2].samples], [1, 2, 3, 4]);
  assert.equal(out[1].markers[0].description, "");
  assert.equal(out[2].continuity.kind, "contiguous");
});
test("wrong-format native acquisition closes the owned source without writing or automatically reopening", async () => {
  const port = new RdaTestPort([cat(start(), data())]);
  let opens = 0;
  const c = await connectRda({
    format: "int16",
    source,
    openPort: () => {
      opens++;
      return port;
    },
  });
  await c.read();
  await assert.rejects(c.read(), error("unsupported"));
  assert.equal(c.closed, true);
  assert.equal((await c.close()).forced, false);
  assert.equal(port.closeCalls, 1);
  assert.equal(opens, 1);
});
