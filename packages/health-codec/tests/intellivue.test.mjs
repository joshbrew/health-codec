import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeIntellivueDataExport as decode,
  decodeIntellivueFloat as decimal,
  decodeIntellivueMeasurementState as state,
  IntellivueError,
} from "../dist/clinical/intellivue.js";
import {
  options,
  join,
  u16,
  u32,
  list,
  attr,
  numeric,
  wave,
  object,
  observation,
  context,
  pollPayload,
  packet,
} from "./fixtures/intellivue.mjs";
const error = (code) => (e) => e instanceof IntellivueError && e.code === code;
const action = (p) => join(object(), u16(61755), u16(p.length), p);
const attrs = (...a) =>
  decode(
    packet({ commandType: 3, payload: join(object(), list(...a)) }),
    options,
  ).command.attributes;
test("decimal FLOAT preserves manufacturer examples and both signed extrema/exponents", () => {
  for (const [word, value] of [
    [0xfd007d00, 32],
    [0xff000140, 32],
    [0x01000140, 3200],
    [0x02000020, 3200],
    [0xfefe7960, -1000],
    [0x80000001, 1e-128],
    [0x7f000001, 1e127],
  ])
    assert.ok(Math.abs(decimal(word).value - value) <= Math.abs(value) * 1e-15);
  assert.equal(decimal(0x80fffffe).mantissa, -2);
  assert.equal(decimal(0x80fffffe).exponent, -128);
});
test("all special mantissas ignore exponent without conflating NRes with finite data", () => {
  for (const e of [0, 127, 128, 255]) {
    const w = (m) => (e * 0x1000000 + m) >>> 0;
    assert.ok(Number.isNaN(decimal(w(0x7fffff)).value));
    assert.deepEqual(
      [decimal(w(0x800000)).kind, decimal(w(0x800000)).value],
      ["nres", null],
    );
    assert.equal(decimal(w(0x7ffffe)).value, Infinity);
    assert.equal(decimal(w(0x800002)).value, -Infinity);
    assert.equal(decimal(w(0x800001)).kind, "reserved");
  }
  for (const word of [-1, 2 ** 32, NaN, 1.5, "0"])
    assert.throws(() => decimal(word), error("input"));
});
test("all quality flags and unknown bits remain native;not a clinical filter", () => {
  const s = state(0xffff);
  assert.equal(s.raw, 65535);
  assert.equal(s.protocolValid, false);
  assert.equal(s.unknownBits, 0x031c);
  for (const k of [
    "invalid",
    "questionable",
    "unavailable",
    "calibrationOngoing",
    "testData",
    "demoData",
    "validatedData",
    "earlyIndication",
    "measurementOngoing",
    "inAlarm",
    "alarmInhibited",
  ])
    assert.equal(s[k], true, k);
  assert.equal(state(0xe3).protocolValid, true);
  assert.throws(() => state(65536), error("input"));
});
test("extended poll preserves contexts,handles,quality,units,clocks and owned packet views", () => {
  const bytes = packet(),
    r = decode(bytes, options);
  bytes.fill(0);
  assert.equal(r.kind, "result");
  assert.equal(r.invokeId, 41);
  assert.equal(r.command.kind, "action");
  const p = r.command.poll;
  assert.equal(p.sequenceNumber, 65535);
  assert.equal(p.relativeTicks125us, 0xfffffffe);
  assert.equal(p.absoluteTime.invalid, true);
  assert.equal(p.contexts[0].contextId, 7);
  const a = p.contexts[0].observations[0].attributes[0];
  assert.equal(a.kind, "numeric");
  assert.equal(a.value.value.value, 32);
  assert.equal(a.value.unitCode, 0x0aa0);
  assert.equal(a.value.physioId, 0x4182);
  assert.equal(a.raw.buffer, r.raw.buffer);
  assert.equal(a.value.raw.buffer, r.raw.buffer);
  assert.equal(p.raw.buffer, r.raw.buffer);
  assert.equal(r.raw[0], 0xe1);
});
test("single poll has no fabricated sequence and permits empty terminal list/context", () => {
  const p = pollPayload({ extended: false, contexts: [context()] }),
    r = decode(
      packet({ payload: join(object(), u16(3094), u16(p.length), p) }),
      options,
    );
  assert.equal(r.command.poll.kind, "single");
  assert.equal(r.command.poll.sequenceNumber, null);
  assert.equal(r.command.poll.contexts[0].observations.length, 0);
  const empty = pollPayload({ contexts: [] });
  assert.equal(
    decode(packet({ payload: action(empty) }), options).command.poll.contexts
      .length,
    0,
  );
});
test("compound numerics preserve variable count and per-value native sentinel/state", () => {
  const [a] = attrs(
    attr(2379, list(numeric(0x00800000, 0x8000), numeric(0x007ffffe, 0))),
  );
  assert.equal(a.values.length, 2);
  assert.equal(a.values[0].value.kind, "nres");
  assert.equal(a.values[0].state.invalid, true);
  assert.equal(a.values[1].value.value, Infinity);
});
test("wave bytes stay encoded and compound waves retain distinct state/physio IDs", () => {
  const result = attrs(
    attr(2414, wave()),
    attr(2407, list(wave(Uint8Array.of(1, 2), 0x0800), wave(Uint8Array.of(3)))),
  );
  assert.equal(result[0].kind, "wave");
  assert.deepEqual([...result[0].value.samples], [0, 255, 128]);
  assert.equal(result[0].value.samples.buffer, result[0].raw.buffer);
  assert.equal(result[1].values.length, 2);
  assert.equal(result[1].values[0].state.testData, true);
});
test("sample spec/scale/time/unit/type decode without applying conversion or metadata caching", () => {
  const a = attrs(
    attr(2413, join(u16(64), Uint8Array.of(16, 12), u16(0x1000))),
    attr(2415, join(u32(0x007fffff), u32(0x01000140), u16(0), u16(65535))),
    attr(2445, u32(800)),
    attr(2439, Uint8Array.of(0x20, 0x26, 0x11, 1, 12, 0, 0, 0)),
    attr(2454, u16(544)),
    attr(2351, join(u16(1), u16(6))),
  );
  assert.equal(a[0].sampleSizeBits, 16);
  assert.equal(a[0].flags, 0x1000);
  assert.equal(a[1].upperAbsolute.value, 3200);
  assert.ok(Number.isNaN(a[1].lowerAbsolute.value));
  assert.equal(a[2].ticks125us, 800);
  assert.equal(a[3].value.rawBcd[0], 0x20);
  assert.equal(a[3].value.invalid, false);
  assert.equal(a[4].code, 544);
  assert.equal(a[5].partition, 1);
});
test("unknown attributes retain duplicate/order and raw AVA payloads", () => {
  const a = attrs(
    attr(0xfffd, Uint8Array.of(1, 0, 2)),
    attr(0xfefe, Uint8Array.of(3)),
    attr(0xfefe, Uint8Array.of(4)),
  );
  assert.deepEqual(
    a.map((x) => x.id),
    [0xfffd, 0xfefe, 0xfefe],
  );
  assert.ok(a.every((x) => x.kind === "opaque"));
  assert.deepEqual([...a[0].valueBytes], [1, 0, 2]);
});
test("linked results expose each full command without accumulating/reordering transactions", () => {
  const a = decode(packet({ ro: 5, linkedState: 3, linkedCount: 1 }), options),
    b = decode(packet(), options);
  assert.equal(a.kind, "linked-result");
  assert.equal(a.linked.state, 3);
  assert.equal(a.linked.count, 1);
  assert.equal(a.command.poll.contexts.length, 1);
  assert.equal(b.kind, "result");
});
test("error/unknown operation and unknown command are preserved with exact declared lengths", () => {
  const body = join(u16(41), u16(15), u16(3), Uint8Array.of(2, 4, 6)),
    r = decode(
      join(u16(0xe100), u16(2), u16(3), u16(body.length), body),
      options,
    );
  assert.equal(r.kind, "error");
  assert.equal(r.errorCode, 15);
  assert.deepEqual([...r.errorBytes], [2, 4, 6]);
  const unknown = decode(
    join(u16(0xe100), u16(2), u16(99), u16(1), Uint8Array.of(7)),
    options,
  );
  assert.equal(unknown.kind, "unknown-operation");
  assert.equal(
    decode(packet({ commandType: 999, payload: Uint8Array.of(9) }), options)
      .command.kind,
    "opaque",
  );
});
test("event,action invoke and get/set replies decode structurally without issuing commands", () => {
  const p = Uint8Array.of(1, 2),
    event = join(object(), u32(123), u16(0x0d06), u16(p.length), p);
  const e = decode(packet({ ro: 1, commandType: 1, payload: event }), options);
  assert.equal(e.kind, "invoke");
  assert.equal(e.command.relativeTicks125us, 123);
  const a = decode(
    packet({ ro: 1, payload: join(object(), u32(0), u16(3094), u16(0)) }),
    options,
  );
  assert.equal(a.command.scope, 0);
  assert.equal(a.command.poll, null);
  assert.equal(
    decode(packet({ commandType: 5, payload: join(object(), list()) }), options)
      .command.kind,
    "set-result",
  );
});
test("every truncated prefix/body and trailing octet fails closed", () => {
  const p = packet();
  for (let n = 0; n < p.length; n++)
    assert.throws(() => decode(p.subarray(0, n), options), error("format"));
  assert.throws(
    () => decode(join(p, Uint8Array.of(0)), options),
    error("format"),
  );
  const wrong = p.slice();
  wrong[3] = 3;
  assert.throws(() => decode(wrong, options), error("format"));
  wrong.set([0, 0], 0);
  assert.throws(() => decode(wrong, options), error("format"));
});
test("all nested length/count fields are fenced,including numeric and wave payload tails", () => {
  for (const value of [numeric().subarray(0, 9), join(numeric(), u16(0))])
    assert.throws(() => attrs(attr(2384, value)), error("format"));
  assert.throws(
    () => attrs(attr(2379, join(u16(2), u16(10), numeric()))),
    error("format"),
  );
  assert.throws(
    () => attrs(attr(2414, join(u16(1), u16(0), u16(4), Uint8Array.of(1)))),
    error("format"),
  );
  const malformed = join(u16(1), u16(0));
  assert.throws(
    () =>
      decode(
        packet({
          payload: join(object(), u16(61755), u16(malformed.length), malformed),
        }),
        options,
      ),
    error("format"),
  );
});
test("global item and packet/backing limits reject before unbounded work", () => {
  const p = packet();
  assert.throws(
    () => decode(p, { ...options, maxItems: 2 }),
    error("capacity"),
  );
  assert.throws(
    () => decode(p, { ...options, maxPacketBytes: p.length - 1 }),
    error("capacity"),
  );
  const backing = new Uint8Array(1048577);
  assert.throws(() => decode(backing.subarray(0, 8), options), error("input"));
  if (typeof SharedArrayBuffer !== "undefined")
    assert.throws(
      () => decode(new Uint8Array(new SharedArrayBuffer(8)), options),
      error("input"),
    );
});
test("strict inert options require profile and context;getters and unknown keys do not run", () => {
  for (const o of [
    { contextId: 2 },
    { ...options, contextId: -1 },
    { ...options, extra: 1 },
    { ...options, maxItems: 0 },
    { ...options, maxPacketBytes: 65508 },
  ])
    assert.throws(() => decode(packet(), o), error("input"));
  let called = false;
  const o = { ...options };
  Object.defineProperty(o, "contextId", {
    enumerable: true,
    get() {
      called = true;
      return 2;
    },
  });
  assert.throws(() => decode(packet(), o), error("input"));
  assert.equal(called, false);
});
