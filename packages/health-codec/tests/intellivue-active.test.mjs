import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import {
  openIntellivueSession,
  intellivueDevice,
  openIntellivueFeed,
  decodeIntellivueDataExport,
  IntellivueError,
  encodeIntellivueAssociationControl,
} from "../dist/clinical/intellivue.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  activeOptions,
  syntheticPort,
  result,
  peer,
} from "./fixtures/intellivue-active.mjs";
import {
  accepted,
  mdsPacket,
  offer,
  u16,
  u32,
  join,
  attr,
} from "./fixtures/intellivue-control.mjs";
const rejects = (p, code) =>
  assert.rejects(p, (e) => e instanceof IntellivueError && e.code === code);
test("setup negotiates,confirms MDS and stays idle without polling;release is confirmed", async () => {
  const p = syntheticPort(),
    c = await openIntellivueSession(activeOptions(p));
  assert.equal(c.metadata().mode, "active-read-only");
  assert.equal(c.metadata().initialDatagramIndex, 2);
  assert.equal(c.initialCreate().receivedDatagramIndex, 1);
  assert.equal(c.mds().object.objectClass, 33);
  assert.equal(c.stats().polls, 0);
  assert.equal(p.writes.length, 2);
  const ack = decodeIntellivueDataExport(p.writes[1], {
    profile: offer.profile,
    contextId: 2,
  });
  assert.equal(ack.kind, "result");
  assert.equal(ack.invokeId, 41);
  const close = await c.close();
  assert.equal(close.associationReleased, true);
  assert.equal(close.forced, false);
  assert.equal(close.portClosed, true);
  assert.equal(close.nativeAcquisitionStopped, false);
  assert.equal((await c.close()).associationReleased, true);
});
test("common typed getter keeps the native wire cursor after handshake without a second wrapper", async () => {
  const p = syntheticPort(),
    d = createHealthApi({
      monitor: intellivueDevice(
        {
          heartRate: { kind: "numeric", physioIds: [0x4182] },
          activity: true,
          profile: true,
        },
        {
          transport: "intellivue-udp",
          connect: (_input, signal) =>
            openIntellivueSession(activeOptions(p, { signal })),
        },
      ),
    }).device("monitor");
  try {
    await d.start({});
    assert.equal(d.source.transport, "intellivue-udp");
    const r = await d.getHeartRate();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.receivedDatagramIndex, 2);
    assert.equal(r.data.heartRate.records[0].value.value.value, 32);
    assert.strictEqual(
      r.data.heartRate.records[0].value.raw.buffer,
      r.raw.frame.raw.buffer,
    );
    assert.equal(d.api.connection().association().extension.waveforms, true);
  } finally {
    await d.disconnect();
  }
  assert.equal(d.api.lastCloseResult.associationReleased, true);
});
test("single requests are rate limited per object and use fresh correlation IDs", async () => {
  const p = syntheticPort(),
    c = await openIntellivueSession(activeOptions(p));
  try {
    const first = await c.read(),
      before = performance.now(),
      second = await c.read();
    assert.ok(performance.now() - before >= 900);
    assert.notEqual(first.frame.invokeId, second.frame.invokeId);
    assert.equal(p.stats().maxReaders, 1);
    assert.equal(c.stats().polls, 2);
  } finally {
    await c.close();
  }
});
test("linked replies keep packet boundaries and reject malformed ordering", async () => {
  for (const bad of [false, true]) {
    const p = syntheticPort({
        onPoll: (b, push) => {
          push(result(b, { ro: 5, linkedState: 3, linkedCount: bad ? 2 : 1 }));
          push(result(b));
        },
      }),
      c = await openIntellivueSession(activeOptions(p));
    try {
      if (bad) await rejects(c.read(), "format");
      else {
        const a = await c.read();
        assert.equal(a.frame.kind, "linked-result");
        assert.ok(c.stats().retainedReplyBytes > 0);
        assert.equal((await c.read()).frame.kind, "result");
        assert.equal(c.stats().retainedReplyBytes, 0);
      }
    } finally {
      await c.close();
    }
  }
});
test("periodic extended results retain sequence and renew with bounded old request correlation", async () => {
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
  try {
    const a = await c.read(),
      request = p.writes.at(-1);
    p.push(result(request, { sequence: 1 }));
    const b = await c.read();
    assert.equal(a.frame.command.poll.sequenceNumber, 0);
    assert.equal(b.frame.command.poll.sequenceNumber, 1);
    await delay(1550);
    const next = await c.read();
    assert.notEqual(next.frame.invokeId, a.frame.invokeId);
    assert.equal(c.stats().polls, 2);
    assert.ok(c.stats().requests <= 2);
  } finally {
    await c.close();
  }
});
test("multiple periodic sources share the same native cursor and preserve independent sequence", async () => {
  const p = syntheticPort(),
    c = await openIntellivueSession(
      activeOptions(p, {
        polls: [
          {
            kind: "extended",
            objectType: "waves",
            attributeGroup: 0x0803,
            activePeriodTicks125us: 32000,
          },
          {
            kind: "extended",
            objectType: "numerics",
            attributeGroup: 0x0803,
            activePeriodTicks125us: 32000,
          },
        ],
      }),
    );
  try {
    const a = await c.read(),
      b = await c.read();
    assert.equal(a.frame.command.poll.polledObjectType.code, 9);
    assert.equal(b.frame.command.poll.polledObjectType.code, 6);
    assert.equal(p.stats().maxReaders, 1);
  } finally {
    await c.close();
  }
});
test("wrong invoke,poll,object,group or periodic sequence fails visibly and closes the source", async () => {
  for (const change of [
    { invokeId: 600 },
    { pollNumber: 600 },
    { wrongObject: true },
    { objectCode: 42 },
    { attributeGroup: 1 },
    { sequence: 2 },
  ]) {
    const p = syntheticPort({ onPoll: (b, push) => push(result(b, change)) }),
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
    await rejects(c.read(), "format");
    assert.equal(p.closed, true);
    await c.close();
  }
});
test("repeated/split Create packets are confirmed and delivered with original native indices", async () => {
  const p = syntheticPort({
      onPoll: (b, push) => {
        push(mdsPacket());
        push(result(b));
      },
    }),
    c = await openIntellivueSession(activeOptions(p));
  try {
    const event = await c.read();
    assert.equal(event.frame.command.eventType, 3334);
    assert.equal(event.receivedDatagramIndex, 2);
    assert.equal((await c.read()).receivedDatagramIndex, 3);
    assert.equal(p.writes.filter((b) => b[0] === 225 && b[5] === 2).length, 2);
  } finally {
    await c.close();
  }
});
test("unaccepted waveform requests and invalid host inputs fail before polling", async () => {
  const p = syntheticPort({
    onAssociation: (_b, push) => {
      push(accepted({ bits: 0x80000000 }));
      push(mdsPacket());
    },
  });
  await rejects(
    openIntellivueSession(
      activeOptions(p, {
        polls: [
          { kind: "extended", objectType: "waves", attributeGroup: 0x0803 },
        ],
      }),
    ),
    "capability",
  );
  assert.equal(p.closed, true);
  assert.deepEqual(
    p.writes.map((b) => b[0]),
    [13, 25],
  );
  let opens = 0;
  const o = activeOptions(syntheticPort(), {
    openDatagrams: () => {
      opens++;
      throw Error();
    },
    peer: { address: "224.0.0.1", port: 24105 },
  });
  await rejects(openIntellivueSession(o), "input");
  assert.equal(opens, 0);
});
test("active read cancellation/deadline and concurrent read cleanup remain bounded", async () => {
  const p = syntheticPort({ onPoll: () => {} }),
    signal = new AbortController(),
    c = await openIntellivueSession(
      activeOptions(p, { signal: signal.signal }),
    );
  const first = c.read();
  await delay(10);
  await rejects(c.read(), "busy");
  signal.abort();
  await rejects(first, "aborted");
  assert.equal(p.closed, true);
  await c.close();
  const stalled = syntheticPort({ onPoll: () => {} }),
    d = await openIntellivueSession(activeOptions(stalled, { timeoutMs: 30 }));
  await rejects(d.read(), "deadline");
  assert.equal(stalled.closed, true);
  await d.close();
});
test("MDS confirmation uses the explicit host clock and wrong peer is rejected", async () => {
  const p = syntheticPort(),
    c = await openIntellivueSession(
      activeOptions(p, {
        resultClock: { kind: "host-supplied", nowTicks125us: () => 0xabcdef01 },
      }),
    );
  try {
    assert.equal(
      decodeIntellivueDataExport(p.writes[1], {
        profile: offer.profile,
        contextId: 2,
      }).command.relativeTicks125us,
      0xabcdef01,
    );
    p.push(mdsPacket(), { ...peer, port: 1 });
    await rejects(c.read(), "format");
  } finally {
    await c.close();
  }
});
test("same active port cannot be leased by passive feed;foreign rejection leaves owner intact", async () => {
  const p = syntheticPort(),
    c = await openIntellivueSession(activeOptions(p));
  try {
    await rejects(
      openIntellivueFeed({
        ...activeOptions(p),
        profile: offer.profile,
        contextId: 2,
        mode: "passive-authorized-packets",
        association: undefined,
        polls: undefined,
        resultClock: undefined,
        peer: undefined,
      }),
      "input",
    );
    await rejects(
      openIntellivueFeed({
        profile: offer.profile,
        contextId: 2,
        mode: "passive-authorized-packets",
        source: activeOptions(p).source,
        openDatagrams: () => p,
      }),
      "ownership",
    );
    assert.equal(p.closed, false);
    assert.equal((await c.read()).frame.kind, "result");
  } finally {
    await c.close();
  }
});
test("closing a waiting read sends abort and reports unconfirmed association without another reader", async () => {
  const p = syntheticPort({ onPoll: () => {} }),
    c = await openIntellivueSession(activeOptions(p));
  const pending = c.read();
  await delay(10);
  const report = await c.close();
  await rejects(pending, "closed");
  assert.equal(report.abortSent, true);
  assert.equal(report.associationReleased, false);
  assert.equal(report.forced, true);
  assert.equal(p.stats().maxReaders, 1);
});
test("unconfirmed release and remote abort terminate without pretending graceful shutdown", async () => {
  const p = syntheticPort({ onControl: () => {} }),
    c = await openIntellivueSession(activeOptions(p, { closeTimeoutMs: 30 }));
  const before = performance.now(),
    r = await c.close();
  assert.ok(performance.now() - before < 150);
  assert.equal(r.associationReleased, false);
  assert.equal(r.forced, true);
  const q = syntheticPort({
      onPoll: (_b, push) => push(encodeIntellivueAssociationControl("abort")),
    }),
    d = await openIntellivueSession(activeOptions(q));
  await rejects(d.read(), "association-aborted");
  assert.equal(d.lastControl().kind, "abort");
  await d.close();
});
test("a waiting periodic reader sends confirmed lightweight keepalive without another native read", async () => {
  const p = syntheticPort(),
    c = await openIntellivueSession(
      activeOptions(p, {
        timeoutMs: 8000,
        polls: [
          {
            kind: "extended",
            objectType: "waves",
            attributeGroup: 0x0803,
            activePeriodTicks125us: 160000,
          },
        ],
      }),
    );
  try {
    await c.read();
    const r = await c.read();
    assert.equal(r.frame.command.poll.polledObjectType.code, 54);
    assert.equal(r.frame.command.poll.polledAttributeGroup, 0x0811);
    assert.equal(c.stats().keepalives, 1);
    assert.equal(p.stats().maxReaders, 1);
  } finally {
    await c.close();
  }
});
test("unconfirmed initial requests and exhausted renewal slots fail instead of silent retry or eviction", async () => {
  const p = syntheticPort({ onPoll: () => {} }),
    c = await openIntellivueSession(
      activeOptions(p, { replyTimeoutMs: 25, timeoutMs: 1000 }),
    );
  await rejects(c.read(), "deadline");
  assert.equal(c.stats().polls, 1);
  await c.close();
  const q = syntheticPort(),
    d = await openIntellivueSession(
      activeOptions(q, {
        maxRequests: 1,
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
  await d.read();
  await delay(1550);
  await rejects(d.read(), "capacity");
  assert.equal(d.stats().polls, 1);
  await d.close();
});
test("native remote-operation errors remain raw,stop the failed plan and are never retried", async () => {
  const p = syntheticPort({
      onPoll: (b, push) => {
        const request = decodeIntellivueDataExport(b, {
          profile: offer.profile,
          contextId: 2,
        });
        const body = join(
          u16(request.invokeId),
          u16(15),
          u16(3),
          Uint8Array.of(1, 2, 3),
        );
        push(join(u16(0xe100), u16(2), u16(3), u16(body.length), body));
      },
    }),
    c = await openIntellivueSession(activeOptions(p));
  const r = await c.read();
  assert.equal(r.frame.kind, "error");
  assert.equal(r.frame.errorCode, 15);
  assert.strictEqual(c.lastRemoteError(), r.frame);
  await rejects(c.read(), "remote-error");
  assert.equal(c.stats().polls, 1);
  await c.close();
});
test("startup refusal/abort are actionable codes and a missing Create has a whole-setup deadline", async () => {
  for (const [bytes, code] of [
    [Uint8Array.of(12, 3, 50, 1, 0), "association-refused"],
    [encodeIntellivueAssociationControl("abort"), "association-aborted"],
  ]) {
    const p = syntheticPort({ onAssociation: (_b, push) => push(bytes) });
    await rejects(openIntellivueSession(activeOptions(p)), code);
    assert.equal(p.closed, true);
    assert.equal(p.writes.length, 1);
  }
  const p = syntheticPort({ onAssociation: (_b, push) => push(accepted()) });
  await rejects(
    openIntellivueSession(activeOptions(p, { timeoutMs: 25 })),
    "deadline",
  );
  assert.equal(p.closed, true);
});
test("accepted receive MTU is enforced independently of the larger datagram ceiling", async () => {
  const p = syntheticPort({
    onAssociation: (_b, push) => {
      push(accepted({ rx: 300 }));
      push(mdsPacket());
    },
    onPoll: (_b, push) => push(mdsPacket([attr(0xabcd, new Uint8Array(400))])),
  });
  const c = await openIntellivueSession(activeOptions(p));
  await rejects(c.read(), "capacity");
  assert.equal(p.closed, true);
  await c.close();
});
