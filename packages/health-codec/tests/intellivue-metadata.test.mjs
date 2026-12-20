import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeIntellivueDataExport as decode,
  intellivueMetadataDefinitions as definitions,
  createIntellivueTransactionTracker as tracker,
} from "../dist/clinical/intellivue.js";
import {
  options,
  join,
  u16,
  u32,
  list,
  attr,
  object,
  packet,
  unicode,
  label,
  sized,
  alarm,
  metadataWire,
  attributePacket,
} from "./fixtures/intellivue-metadata.mjs";
const error = (code) => (e) => e.code === code;
const attributes = (...a) =>
  decode(attributePacket(...a), { ...options, maxPacketBytes: 65507 }).command
    .attributes;
function decoded({
  ro = 2,
  invoke = 41,
  contextId = 2,
  count = 1,
  state = 3,
  commandType = 7,
} = {}) {
  const bytes = packet({
    ro,
    linkedCount: count,
    linkedState: state,
    commandType,
  });
  const at = ro === 5 ? 10 : 8;
  bytes.set(u16(invoke), at);
  bytes.set(u16(contextId), 2);
  return decode(bytes, { ...options, contextId });
}
test("53 added metadata IDs have frozen named layouts and consume real nested AVAs", () => {
  assert.equal(Object.keys(definitions).length, 53);
  assert.ok(Object.isFrozen(definitions));
  for (const [id, definition] of Object.entries(definitions)) {
    assert.ok(Object.isFrozen(definition));
    const [a] = attributes(attr(Number(id), metadataWire(definition.layout)));
    assert.notEqual(a.kind, "opaque", definition.name);
    assert.equal(a.id, Number(id));
    assert.equal(a.raw.buffer, a.valueBytes.buffer);
  }
});
test("UTF16 code units,NUL/private characters and lone surrogates remain exact without replacement", () => {
  const [a, b] = attributes(
    attr(0x095c, unicode("A\ue40d\ud800\0")),
    attr(0x095a, unicode("")),
  );
  assert.equal(a.value.text, "A\ue40d\ud800\0");
  assert.equal(a.value.terminalNul, true);
  assert.equal(a.value.text.charCodeAt(2), 0xd800);
  assert.equal(b.value.text, "");
  assert.equal(a.value.bytes.buffer, a.raw.buffer);
});
test("known strings/labels reject odd lengths,trailing bytes and truncated payloads", () => {
  for (const payload of [
    join(u16(1), Uint8Array.of(65)),
    join(unicode("A"), u16(0)),
    join(u16(4), u16(65)),
  ])
    assert.throws(() => attributes(attr(0x095d, payload)), error("format"));
  assert.throws(
    () => attributes(attr(0x0928, join(label("ABC"), label("OK")))),
    error("format"),
  );
});
test("native identity,MACs,unknown components and production strings are not device/patient attestations", () => {
  const a = attributes(
    attr(0x0928, metadataWire("model")),
    attr(0x0984, metadataWire("bytes")),
    attr(0x0985, metadataWire("system-spec")),
    attr(0x092d, metadataWire("production")),
    attr(0xf100, metadataWire("network")),
  );
  assert.equal(a[0].manufacturer.ascii, "PHI\0");
  assert.equal(a[0].modelNumber.ascii, "MP70\0\0");
  assert.deepEqual([...a[1].bytes], [255, 0, 128, 1, 2, 3]);
  assert.equal(a[2].entries[0].objectSupport[0].maxInstances, 0xffffffff);
  assert.deepEqual([...a[2].entries[1].payload], [9]);
  assert.equal(a[3].entries[0].label.ascii, "J.00.00 ");
  assert.deepEqual([...a[4].ip], [192, 168, 1, 9]);
});
test("enum choices preserve native numeric quality,NRes,and opaque future branches", () => {
  const known = attributes(attr(0x099e, metadataWire("enum")))[0];
  assert.equal(known.state.raw, 0xa003);
  assert.equal(known.value.kind, "object-value");
  assert.equal(known.value.numericValue.kind, "nres");
  assert.equal(known.value.unitCode, 544);
  const a = attributes(attr(0x099e, join(u16(1), u16(0), sized(1, u16(9))))),
    b = attributes(
      attr(0x099e, join(u16(2), u16(0), sized(999, Uint8Array.of(7, 8, 9)))),
    );
  assert.equal(a[0].value.objectId, 9);
  assert.deepEqual([...b[0].payload], [7, 8, 9]);
  assert.equal(b[0].value.kind, "opaque");
});
test("alarm general/string/unknown info preserve native priority,type,state,flags,object and raw text", () => {
  const [a, b] = attributes(
    attr(0x0902, list(alarm(513), alarm(516), alarm(999))),
    attr(0x0904, list()),
  );
  assert.equal(a.category, "patient");
  assert.equal(a.alarms.length, 3);
  assert.equal(a.alarms[0].info.decoded.kind, "general");
  assert.equal(a.alarms[1].info.decoded.label.text, "** \ue40d\ud800\0");
  assert.equal(a.alarms[1].info.decoded.flags, 0x7e00);
  assert.equal(a.alarms[1].alertType, 0x0401);
  assert.equal(a.alarms[1].alertState, 0xf708);
  assert.equal(a.alarms[1].info.decoded.priority, 17);
  assert.equal(a.alarms[1].object.contextId, 7);
  assert.equal(a.alarms[2].info.decoded.kind, "opaque");
  assert.deepEqual([...a.alarms[2].info.payload], [255, 128, 0]);
  assert.equal(a.alarms[0].raw.buffer, a.raw.buffer);
  assert.equal(b.category, "technical");
  assert.equal(b.alarms.length, 0);
});
test("metric/wave calibration and patient measures preserve precision,flags and native units without applying transforms", () => {
  const a = attributes(
    attr(0x093f, metadataWire("metric")),
    attr(0x0964, metadataWire("calibration")),
    attr(0x09dc, metadataWire("measure")),
    attr(0x090c, u16(0xfff6)),
    attr(0x0957, u16(65535)),
    attr(0x0958, new Uint8Array(8).fill(255)),
    attr(0x0986, join(u16(1), u16(33))),
  );
  assert.equal(a[0].structure, 1);
  assert.equal(a[0].componentCount, 3);
  assert.equal(a[0].category, 130);
  assert.ok(Number.isNaN(a[1].lowerAbsolute.value));
  assert.equal(a[1].upperAbsolute.value, 32);
  assert.equal(a[1].calibrationType, 65535);
  assert.equal(a[2].value.rawWord, 0xff000140);
  assert.equal(a[2].unitCode, 2720);
  assert.equal(a[3].value, -10);
  assert.equal(a[4].value, 65535);
  assert.equal(a[5].value.invalid, true);
  assert.equal(a[6].code, 33);
});
test("every known metadata layout fences length mismatch and nested count budgets", () => {
  for (const [id, d] of Object.entries(definitions)) {
    const value = metadataWire(d.layout);
    assert.throws(
      () => attributes(attr(Number(id), value.subarray(0, value.length - 1))),
      error("format"),
    );
    assert.throws(
      () => attributes(attr(Number(id), join(value, Uint8Array.of(0)))),
      error("format"),
    );
  }
  const bytes = attributePacket(attr(0x0902, list(alarm(), alarm())));
  assert.throws(
    () => decode(bytes, { ...options, maxItems: 2 }),
    error("capacity"),
  );
});
test("single-message linked transaction may begin with LAST and requires final normal result", () => {
  const t = tracker(),
    a = decoded({ ro: 5 });
  assert.equal(t.push(a, 0).kind, "pending");
  const r = t.push(decoded(), 1);
  assert.equal(r.kind, "complete");
  assert.equal(r.transaction.kind, "linked");
  assert.equal(r.transaction.frames.length, 2);
  assert.equal(r.transaction.frames[0], a);
  assert.equal(t.stats().bufferedBytes, 0);
  t.finish();
  assert.equal(t.stats().closed, true);
});
test("FIRST/middle/LAST/final results retain every packet without attribute concatenation", () => {
  const t = tracker();
  for (let i = 1; i <= 3; i++)
    assert.equal(
      t.push(
        decoded({ ro: 5, state: i === 1 ? 1 : i === 3 ? 3 : 2, count: i }),
        i,
      ).kind,
      "pending",
    );
  const r = t.push(decoded(), 4);
  assert.equal(r.transaction.frames.length, 4);
  assert.ok(Object.isFrozen(r.transaction.frames));
  assert.deepEqual(
    r.transaction.frames.map((f) => f.kind),
    ["linked-result", "linked-result", "linked-result", "result"],
  );
  t.close();
});
test("interleaved context/invoke transactions remain independent and standalones are not retained", () => {
  const t = tracker();
  t.push(decoded({ ro: 5, invoke: 1 }), 0);
  t.push(decoded({ ro: 5, invoke: 1, contextId: 3 }), 1);
  const solo = t.push(decoded({ invoke: 9 }), 2);
  assert.equal(solo.transaction.kind, "standalone");
  assert.equal(t.stats().transactions, 2);
  assert.equal(
    t.push(decoded({ invoke: 1, contextId: 3 }), 3).transaction.frames[0]
      .contextId,
    3,
  );
  assert.equal(t.push(decoded({ invoke: 1 }), 4).transaction.frames.length, 2);
  assert.equal(t.stats().transactions, 0);
  t.close();
});
test("orphan,duplicate,gapped,wrong-state and missing-LAST sequences fail closed", () => {
  for (const [first, next] of [
    [{ state: 1, count: 2 }, null],
    [{ state: 2, count: 1 }, null],
    [{ state: 4, count: 1 }, null],
    [
      { state: 1, count: 1 },
      { state: 2, count: 3 },
    ],
    [
      { state: 1, count: 1 },
      { state: 1, count: 1 },
    ],
    [
      { state: 3, count: 1 },
      { state: 2, count: 2 },
    ],
  ]) {
    const t = tracker();
    if (next) {
      t.push(decoded({ ro: 5, ...first }), 0);
      assert.throws(
        () => t.push(decoded({ ro: 5, ...next }), 1),
        error("format"),
      );
    } else
      assert.throws(
        () => t.push(decoded({ ro: 5, ...first }), 0),
        error("format"),
      );
    assert.equal(t.stats().closed, true);
    assert.equal(t.stats().frames, 0);
  }
  const t = tracker();
  t.push(decoded({ ro: 5, state: 1 }), 0);
  assert.throws(() => t.push(decoded(), 1), error("format"));
});
test("pending transaction capacity and frame/byte limits never evict or silently return partial success", () => {
  const cases = [
    { opts: { maxTransactions: 1 }, next: () => decoded({ ro: 5, invoke: 2 }) },
    {
      opts: { maxFramesPerTransaction: 2 },
      next: () => decoded({ ro: 5, state: 3, count: 2 }),
      last: true,
    },
    { opts: { maxBufferedBytes: 16 }, firstFails: true },
  ];
  for (const c of cases) {
    const t = tracker(c.opts);
    if (c.firstFails)
      assert.throws(() => t.push(decoded({ ro: 5 }), 0), error("capacity"));
    else {
      t.push(decoded({ ro: 5, state: 1 }), 0);
      if (c.last) {
        t.push(c.next(), 1);
        assert.throws(() => t.push(decoded(), 2), error("capacity"));
      } else assert.throws(() => t.push(c.next(), 1), error("capacity"));
    }
    assert.deepEqual(t.stats(), {
      closed: true,
      transactions: 0,
      frames: 0,
      bufferedBytes: 0,
    });
  }
});
test("expiry,backwards clocks and incomplete finite endings are explicit terminal errors", () => {
  const t = tracker({ maxLifetimeMs: 5 });
  t.push(decoded({ ro: 5 }), 0);
  t.check(4);
  assert.throws(() => t.check(5), error("deadline"));
  assert.equal(t.stats().frames, 0);
  const back = tracker();
  back.push(decoded(), 4);
  assert.throws(() => back.push(decoded(), 3), error("format"));
  const unfinished = tracker();
  unfinished.push(decoded({ ro: 5 }), 0);
  assert.throws(() => unfinished.finish(), error("format"));
  assert.equal(unfinished.stats().closed, true);
});
test("RO header mutation,foreign snapshots and detached retained packets cannot pass provenance checks", () => {
  const f = decoded(),
    foreign = structuredClone(f);
  assert.throws(() => tracker().push(foreign, 0), error("format"));
  const changed = decoded();
  changed.raw[3] = 9;
  assert.throws(() => tracker().push(changed, 0), error("format"));
  const t = tracker(),
    retained = decoded({ ro: 5 });
  t.push(retained, 0);
  structuredClone(retained.raw.buffer, { transfer: [retained.raw.buffer] });
  assert.throws(() => t.push(decoded(), 1), error("format"));
  assert.equal(t.stats().frames, 0);
});
test("command identity drift and errors during a linked transaction remain visible", () => {
  const t = tracker();
  t.push(decoded({ ro: 5 }), 0);
  assert.throws(
    () => t.push(decoded({ commandType: 999 }), 1),
    error("format"),
  );
  const body = join(u16(41), u16(15), u16(0)),
    e = decode(
      join(u16(0xe100), u16(2), u16(3), u16(body.length), body),
      options,
    ),
    pending = tracker();
  pending.push(decoded({ ro: 5 }), 0);
  assert.throws(() => pending.push(e, 1), error("format"));
  const solo = tracker();
  assert.equal(solo.push(e, 0).transaction.kind, "standalone");
  solo.close();
  assert.throws(() => solo.check(1), error("closed"));
});
