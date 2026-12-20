import test from "node:test";
import assert from "node:assert/strict";
import {
  openIntellivueSession,
  decodeIntellivueDataExport,
  IntellivueError,
  negotiateIntellivueAssociation,
  decodeIntellivueAssociation,
} from "../dist/clinical/intellivue.js";
import {
  activeOptions,
  syntheticPort,
  result,
} from "./fixtures/intellivue-active.mjs";
import {
  accepted,
  offer,
  mdsPacket,
  join,
  u16,
} from "./fixtures/intellivue-control.mjs";
test("sustained native session wraps sequence/request counters while reserving a live invoke ID", async (t) => {
  let time = 0;
  t.mock.method(performance, "now", () => time);
  const p = syntheticPort(),
    c = await openIntellivueSession(
      activeOptions(p, {
        polls: [
          {
            kind: "extended",
            objectType: "waves",
            attributeGroup: 0x0803,
            activePeriodTicks125us: 0xffffffff,
          },
          { kind: "single", objectType: "numerics", attributeGroup: 0x0803 },
        ],
      }),
    );
  const observed = new Set();
  let waveRequest;
  try {
    const wave = await c.read();
    assert.equal(wave.frame.invokeId, 1);
    waveRequest = p.writes[2];
    assert.equal(wave.frame.command.poll.sequenceNumber, 0);
    await c.read();
    p.writes.length = 0;
    for (let i = 1; i <= 65537; i++) {
      time += 1000;
      p.push(result(waveRequest, { sequence: i & 65535 }));
      const w = await c.read(),
        n = await c.read();
      assert.equal(w.frame.invokeId, 1);
      assert.equal(w.frame.command.poll.sequenceNumber, i & 65535);
      assert.equal(n.frame.command.poll.polledObjectType.code, 6);
      assert.notEqual(n.frame.invokeId, 1);
      observed.add(n.frame.invokeId);
      assert.equal(c.stats().requests, 1);
      assert.equal(c.stats().retainedReplyBytes, 0);
      assert.equal(p.stats().queued, 0);
      p.writes.length = 0;
    }
    assert.equal(observed.size, 65535);
    assert.ok(observed.has(0) && observed.has(65535) && observed.has(2));
    assert.equal(p.stats().maxReaders, 1);
  } finally {
    await c.close();
  }
});
test("retiring periodic request accepts an in-window late reply and rejects an expired reply", async (t) => {
  let time = 0;
  t.mock.method(performance, "now", () => time);
  const p = syntheticPort(),
    c = await openIntellivueSession(
      activeOptions(p, {
        polls: [
          {
            kind: "extended",
            objectType: "waves",
            attributeGroup: 0x0803,
            activePeriodTicks125us: 16000,
          },
        ],
      }),
    );
  await c.read();
  const original = p.writes.at(-1);
  time = 1500;
  const renewed = await c.read();
  assert.equal(renewed.frame.invokeId, 2);
  time = 2000;
  p.push(result(original, { sequence: 1 }));
  assert.equal((await c.read()).frame.invokeId, 1);
  time = 7100;
  p.push(result(original, { sequence: 2 }));
  await assert.rejects(
    c.read(),
    (e) => e instanceof IntellivueError && e.code === "format",
  );
  assert.equal(p.closed, true);
  await c.close();
});
test("accepted receive envelope also bounds remote-error payloads", async () => {
  const p = syntheticPort({
      onAssociation: (_b, push) => {
        push(accepted({ rx: 300 }));
        push(mdsPacket());
      },
      onPoll: (bytes, push) => {
        const r = decodeIntellivueDataExport(bytes, {
            profile: offer.profile,
            contextId: 2,
          }),
          body = join(u16(r.invokeId), u16(15), u16(400), new Uint8Array(400));
        push(join(u16(0xe100), u16(2), u16(3), u16(body.length), body));
      },
    }),
    c = await openIntellivueSession(activeOptions(p));
  await assert.rejects(c.read(), (e) => e.code === "capacity");
  assert.equal(p.closed, true);
  await c.close();
});
test("association timeout never falls below documented10seconds at the3.3second table boundary", () => {
  for (const ticks of [26399, 26400, 26401, 26666]) {
    const a = negotiateIntellivueAssociation(
      offer,
      decodeIntellivueAssociation(accepted({ period: ticks }), {
        profile: offer.profile,
      }),
    );
    assert.equal(a.associationTimeoutMs, 10000);
  }
});
