import test from "node:test";
import assert from "node:assert/strict";
import * as oxy from "../dist/local/viatom/oxy2-models.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { info, gattFixture, reply } from "./fixtures/viatom.mjs";
import {
  allS3Streams,
  s3Payload,
  s3Parameters,
  s3Wave,
} from "./fixtures/viatom-oxy-s3.mjs";
import { oxy2AutomaticPeer } from "./fixtures/viatom-oxy2-automatic.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));

test("automatic tools share aggregate identity and one nine-model table,without publishing internal policy/engines", () => {
  assert.strictEqual(
    oxy.createViatomOxy2Automatic,
    all.createViatomOxy2Automatic,
  );
  assert.strictEqual(
    oxy.viatomOxy2AutomaticDevice,
    all.viatomOxy2AutomaticDevice,
  );
  for (const key of [
    "oxy2AutomaticPolicy",
    "createViatomAutomatic",
    "snapshotViatomAutomatic",
  ])
    assert.equal(key in all, false);
  assert.equal(Object.keys(oxy.viatomOxy2ModelProfiles).length, 9);
});
test("all nine exact models bind E8FB INFO then only the explicit full stream mask,with literal model metadata", async () => {
  for (const [model, policy] of Object.entries(oxy.viatomOxy2ModelProfiles)) {
    const peer = oxy2AutomaticPeer({ model }),
      g = gattFixture("oxy2", policy.gatt, { peer }),
      streams = allS3Streams(),
      c = oxy.createViatomOxy2Automatic({ ...g.options, streams });
    streams.ppg = false;
    peer.options.expectedInfoPayload.fill(0);
    try {
      await c.ready;
      const m = c.metadata();
      assert.equal(m.model, model);
      assert.equal(m.sdkModelId, policy.sdkModelId);
      assert.equal(m.family, "oxy2");
      assert.equal(m.info.headerProfile, "oxy2-info38-sdk139");
      assert.equal(m.lastAcknowledgedMask, 15);
      assert.deepEqual(
        peer.calls.map((p) => p[1]),
        [225, 16],
      );
      assert.deepEqual(peer.calls[1].slice(7, -1), [15]);
      assert.deepEqual(g.requested, [
        policy.gatt.service,
        policy.gatt.command,
        policy.gatt.response,
      ]);
    } finally {
      await c.close();
    }
  }
});
test("passive startup sends only INFO;all16 mask combinations preserve explicit feed booleans and raw acknowledgements", async () => {
  const p = oxy2AutomaticPeer(),
    c = oxy.createViatomOxy2Automatic(p.options);
  try {
    await c.ready;
    assert.deepEqual(
      p.calls.map((p) => p[1]),
      [225],
    );
    assert.equal(c.metadata().lastAcknowledgedMask, null);
    for (let n = 0; n < 16; n++) {
      const streams = {
          parameters: !!(n & 1),
          wave: !!(n & 2),
          ppg: !!(n & 4),
          accelerometer: !!(n & 8),
        },
        a = await c.setStreaming(streams);
      assert.equal(a.mask, n);
      assert.deepEqual(a.streams, streams);
      assert.equal(a.frame.command, 16);
      assert.deepEqual([...a.frame.payload], [7]);
      assert.equal(p.calls.at(-1)[7], n);
    }
    assert.equal(await c.read(), null);
  } finally {
    await c.close();
  }
});
test("interleaved automatic data/control replies share one FIFO and preserve parameter/sleep,wave,optical and signed XYZ fields", async () => {
  let pushing = false;
  const p = oxy2AutomaticPeer({
      respond: ({ command }) => {
        if (command === 16 && pushing) {
          for (const feed of [17, 18, 19, 20]) p.emit(feed);
        }
      },
    }),
    c = oxy.createViatomOxy2Automatic(p.options);
  try {
    await c.ready;
    pushing = true;
    await c.setStreaming(allS3Streams());
    const rows = [];
    for (let i = 0; i < 4; i++) rows.push(await c.read());
    assert.deepEqual(
      rows.map((r) => r.data.kind),
      ["parameters", "wave", "ppg", "accelerometer"],
    );
    assert.deepEqual(
      rows.map((r) => r.startIndex),
      [0, 0, 0, 0],
    );
    assert.deepEqual(
      rows.map((r) => r.index),
      [0, 1, 2, 3],
    );
    const [a, b, d, e] = rows;
    assert.equal(a.data.intervalFlagsRaw, 228);
    assert.equal(a.data.sleep.startTimestampRaw, 2147483648);
    assert.equal(a.data.sleep.wakeCountRaw, 255);
    assert.equal(a.data.raw[79], 249);
    assert.equal(a.frame.family, "oxy2");
    assert.deepEqual([...b.data.values], [156, 10, 156, 20, 246]);
    assert.equal(b.data.sdkInvertedValues.at(-1), -119);
    assert.deepEqual([...d.data.infrared], [4294967295, 156]);
    assert.deepEqual([...d.data.redSdkSigned], [-2147483648, 246]);
    assert.strictEqual(d.data.red.buffer, d.data.redSdkSigned.buffer);
    assert.deepEqual([...e.data.x], [-32768, 0]);
    assert.deepEqual([...e.data.y], [32767, 1]);
    assert.equal(d.source.targetUserId, "fixture-owner");
    assert.equal(d.clockBasis, "host-receipt");
    assert.equal(d.frame.sequence, 203);
    p.emit(19);
    assert.equal((await c.read()).startIndex, 2);
    assert.equal(await c.read(), null);
    assert.equal(c.stats().retainedBytes, 0);
  } finally {
    await c.close();
  }
});
test("every chunk width preserves fragmented four-feed packets and receipt clocks;unknown push status/counter stay raw", async () => {
  const p = oxy2AutomaticPeer(),
    c = oxy.createViatomOxy2Automatic(p.options);
  await c.ready;
  try {
    for (let width = 1; width <= 28; width++) {
      for (const command of [17, 18, 19, 20])
        p.emit(command, s3Payload(command), { fragment: width });
      for (let i = 0; i < 4; i++)
        assert.equal((await c.read()).frame.family, "oxy2");
    }
    const raw = reply("oxy2", 19, 255, s3Payload(19), 77);
    p.state.notifications(raw, 123456789);
    const r = await c.read();
    assert.equal(r.receivedTimeMs, 123456789);
    assert.equal(r.clock.timeMs, 123456789);
    assert.equal(r.frame.status, 77);
    assert.equal(r.frame.sequence, 255);
    assert.deepEqual(r.frame.raw, raw);
  } finally {
    await c.close();
  }
});
test("stable INFO mismatch stops before enable and on refresh;calendar/packet/reserved fields may change", async () => {
  for (const at of [0, 1, 5, 9, 17, 20, 22, 37, 38]) {
    let n = 0;
    const p = oxy2AutomaticPeer({
        respond: ({ command }) => {
          if (command !== 225) return;
          const b = info();
          if (n++ > 0) b[at] ^= 1;
          return b;
        },
      }),
      c = oxy.createViatomOxy2Automatic(p.options);
    try {
      await c.ready;
      await assert.rejects(c.getInfo(), (e) => e.code === "ownership");
    } finally {
      await c.close();
    }
  }
  const p = oxy2AutomaticPeer({
      respond: ({ command }) => {
        if (command !== 225) return;
        const b = info();
        b[38] ^= 1;
        return b;
      },
    }),
    c = oxy.createViatomOxy2Automatic({
      ...p.options,
      streams: allS3Streams(),
    });
  await assert.rejects(c.ready, (e) => e.code === "ownership");
  assert.deepEqual(
    p.calls.map((x) => x[1]),
    [225],
  );
  await c.close();
  const q = oxy2AutomaticPeer({
      respond: ({ command }) => {
        if (command !== 225) return;
        const b = info();
        for (const at of [18, 19, 24, 31, 33, 47]) b[at] ^= 1;
        return b;
      },
    }),
    d = oxy.createViatomOxy2Automatic(q.options);
  try {
    await d.ready;
    await d.getInfo();
    assert.equal(d.metadata().info.serial, "SYNTHETIC");
  } finally {
    await d.close();
  }
});
test("common selected getters preserve raw optics/sleep/XYZ/parameter hints through one cursor;display selection stays distinct", async () => {
  const p = oxy2AutomaticPeer({ model: "O2Ring SC" }),
    d = createHealthApi({
      ring: oxy.viatomOxy2AutomaticDevice(
        {
          heartRate: true,
          oxygenSaturation: true,
          ppg: "raw-optical",
          sleep: true,
          accelerometer: true,
          profile: true,
        },
        p.options,
      ),
    }).device("ring");
  assert.equal(p.calls.length, 0);
  try {
    await d.start({});
    assert.equal((await d.getProfile()).data.profile.sdkModelId, 226);
    p.emit(19);
    assert.equal((await d.getPpg()).data.ppg.infrared[0], 4294967295);
    p.emit(20);
    assert.equal((await d.getAccelerometer()).data.accelerometer.z[0], -1);
    p.emit(17);
    assert.equal((await d.getSleep()).data.sleep.startTimestampRaw, 2147483648);
    p.emit(17);
    assert.equal((await d.getHeartRate()).data.heartRate.values[0], 65535);
    p.emit(17);
    assert.equal(
      (await d.getOxygenSaturation()).data.oxygenSaturation.parameters
        .batteryPercent,
      85,
    );
    assert.deepEqual(
      p.calls.map((p) => p[1]),
      [225],
    );
    assert.equal("getRawPpg" in d.api.connection(), false);
    assert.equal("specific" in d, false);
  } finally {
    await d.disconnect();
  }
  const q = oxy2AutomaticPeer(),
    w = createHealthApi({
      ring: oxy.viatomOxy2AutomaticDevice({ ppg: true }, q.options),
    }).device("ring");
  try {
    await w.start({});
    q.emit(18);
    assert.deepEqual(
      [...(await w.getPpg()).data.ppg.values],
      [156, 10, 156, 20, 246],
    );
  } finally {
    await w.disconnect();
  }
});
test("frame and allocation overflows close and clear queued data without eviction;partial close reports retained bytes", async () => {
  for (const bounds of [{ maxBufferedFrames: 1 }, { maxBufferedBytes: 1 }]) {
    const p = oxy2AutomaticPeer(),
      c = oxy.createViatomOxy2Automatic({ ...p.options, ...bounds });
    await c.ready;
    p.emit(19);
    p.emit(19);
    await tick();
    assert.equal(c.closed, true);
    assert.equal(c.stats().queuedFrames, 0);
    assert.equal(c.stats().retainedBytes, 0);
    await c.close();
  }
  const p = oxy2AutomaticPeer(),
    c = oxy.createViatomOxy2Automatic(p.options);
  await c.ready;
  p.emit(19);
  p.state.notifications(reply("oxy2", 18, 3, s3Wave()).slice(0, 9));
  const close = await c.close();
  assert.equal(close.partialBytes, 9);
  assert.equal(close.discardedFrames, 1);
  assert.equal(close.nativeAcquisitionStopped, false);
  assert.equal(c.stats().retainedBytes, 0);
});
test("demand and automatic handles share link ownership;closing a competitor cannot steal or close the active session", async () => {
  const p = oxy2AutomaticPeer(),
    c = oxy.createViatomOxy2Automatic(p.options);
  await c.ready;
  const demand = oxy.createViatomOxy2Model({
    ...p.options,
    profile: "oxy2-models-sdk139",
  });
  await assert.rejects(demand.ready, (e) => e.code === "ownership");
  await demand.close();
  assert.equal(p.state.closeCalls, 0);
  p.emit(20);
  assert.equal((await c.read()).data.kind, "accelerometer");
  await c.close();
  assert.equal(p.state.closeCalls, 1);
});
test("response-counter contracts stay explicit;failed control status,deadlines,exclusive operations and abort use canonical cleanup", async () => {
  for (const responseCounter of ["echo-request", "preserve"]) {
    const p = oxy2AutomaticPeer({
        respond: ({ command }) => {
          if (command === 16) {
            queueMicrotask(() =>
              p.state.notifications(reply("oxy2", 16, 99, Uint8Array.of(7))),
            );
            return { noReply: true };
          }
        },
      }),
      c = oxy.createViatomOxy2Automatic({ ...p.options, responseCounter });
    await c.ready;
    try {
      if (responseCounter === "preserve")
        assert.equal((await c.setStreaming(allS3Streams())).frame.sequence, 99);
      else
        await assert.rejects(
          c.setStreaming(allS3Streams()),
          (e) => e.code === "ownership",
        );
    } finally {
      await c.close();
    }
  }
  const p = oxy2AutomaticPeer({
      respond: ({ command }) =>
        command === 16 ? { noReply: true } : undefined,
    }),
    c = oxy.createViatomOxy2Automatic({ ...p.options, timeoutMs: 20 });
  await c.ready;
  const pending = c.setStreaming(allS3Streams());
  await tick();
  await assert.rejects(c.getInfo(), (e) => e.code === "busy");
  p.emit(19);
  assert.equal((await c.read()).data.kind, "ppg");
  await assert.rejects(pending, (e) => e.code === "deadline");
  await c.close();
  const q = oxy2AutomaticPeer(),
    a = new AbortController(),
    d = oxy.createViatomOxy2Automatic({ ...q.options, signal: a.signal });
  await d.ready;
  q.emit(19);
  a.abort();
  await tick();
  assert.equal(d.closed, true);
  assert.equal(d.stats().retainedBytes, 0);
  await d.close();
  const r = oxy2AutomaticPeer({
      respond: ({ command }) =>
        command === 16 ? { payload: new Uint8Array(), status: 242 } : undefined,
    }),
    e = oxy.createViatomOxy2Automatic(r.options);
  await e.ready;
  await assert.rejects(
    e.setStreaming(allS3Streams()),
    (x) => x.code === "access-required",
  );
  await e.close();
});
test("malformed source counts/short parameter bodies and unknown command frames fail closed rather than inventing data", async () => {
  for (const [command, payload] of [
    [17, new Uint8Array(14)],
    [18, new Uint8Array(7)],
    [19, Uint8Array.of(1, 0)],
    [20, Uint8Array.of(1, 0)],
    [5, new Uint8Array()],
  ]) {
    const p = oxy2AutomaticPeer(),
      c = oxy.createViatomOxy2Automatic(p.options);
    await c.ready;
    p.emit(command, payload);
    await tick();
    assert.equal(c.closed, true);
    assert.equal(c.stats().retainedBytes, 0);
    await c.close();
  }
  const p = oxy2AutomaticPeer(),
    c = oxy.createViatomOxy2Automatic(p.options);
  try {
    await c.ready;
    p.emit(17, s3Parameters(false));
    assert.equal((await c.read()).data.sleep, null);
    for (const cmd of [19, 20]) {
      p.emit(cmd, Uint8Array.of(0, 0));
      assert.equal((await c.read()).data.count, 0);
    }
  } finally {
    await c.close();
  }
});
test("wrong GATT never falls back;cipher/file/demand/protocol/budget choices reject before opening", async () => {
  const p = oxy2AutomaticPeer();
  for (const extra of [
    { model: "OxyU SE" },
    { model: "O2M" },
    { model: "__proto__" },
    { profile: "oxy2-models-sdk139" },
    { fileAccess: undefined },
    { createCipher: () => {} },
    { family: "oxy2" },
    { waveform: false },
    { expectedSerial: "SYNTHETIC" },
    { hid: undefined },
    { responseCounter: "guess" },
    { streams: { ppg: true } },
    { expectedInfoPayload: new Uint8Array(38) },
    { maxBufferedFrames: 0 },
    { maxBufferedBytes: 0 },
    { maxPayloadBytes: 37 },
  ])
    assert.throws(() =>
      oxy.createViatomOxy2Automatic({ ...p.options, ...extra }),
    );
  assert.equal(p.calls.length, 0);
  const g = gattFixture("oxy2", all.viatomGatt.oxy, { peer: p }),
    c = oxy.createViatomOxy2Automatic(g.options);
  try {
    await assert.rejects(c.ready);
    assert.deepEqual(g.requested, [all.viatomGatt.oxy2.service]);
  } finally {
    await c.close();
  }
});
