import test from "node:test";
import assert from "node:assert/strict";
import {
  createViatomEcn,
  createViatomEcnStream,
  viatomEcnStreamDevice,
  decodeViatomEcnState,
  viatomEcnGatt,
} from "../dist/local/viatom/ecn.js";
import {
  createViatomEcnStream as rootCreate,
  viatomEcnStreamDevice as rootDevice,
  ViatomError,
} from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  ecnStreamPeer,
  ecnPeer,
  ecnState,
  ecnLive,
  ecnFile,
} from "./fixtures/viatom-ecn.mjs";
import { gattFixture } from "./fixtures/viatom.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
test("canonical stream factories share identity and standalone03 supports native4 plus untouched extensions", async () => {
  assert.equal(rootCreate, createViatomEcnStream);
  assert.equal(rootDevice, viatomEcnStreamDevice);
  for (const n of [4, 5, 10, 11, 255]) {
    const b = new Uint8Array(n);
    b.set(ecnState().slice(0, Math.min(n, 10)));
    const r = decodeViatomEcnState(b);
    assert.equal(r.durationRaw, 0x9234);
    assert.equal(r.reserved.length, n - 4);
    assert.deepEqual(r.raw, b);
  }
  const f = ecnPeer({
      respond: (q) => (q.command === 3 ? ecnState().slice(0, 4) : undefined),
    }),
    c = createViatomEcn(f.options);
  try {
    await c.ready;
    assert.equal(c.metadata().startupState.raw.length, 4);
    assert.equal((await c.getState()).data.reserved.length, 0);
  } finally {
    await c.close();
  }
  assert.throws(
    () => decodeViatomEcnState(new Uint8Array(8193)),
    code("capacity"),
  );
});
test("stream startup is state-only by default, read is nonblocking and never emits06/08 polls", async () => {
  const f = ecnStreamPeer(),
    c = createViatomEcnStream(f.options);
  try {
    await c.ready;
    assert.deepEqual(
      f.commands.map((q) => q.command),
      [3],
    );
    assert.equal(c.metadata().profile, "ecn-sdk139-stream");
    assert.equal(c.metadata().mode, "explicit-push-control");
    assert.deepEqual(c.metadata().controls, {
      realtime: null,
      collection: null,
    });
    assert.equal(await c.read(), null);
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(f.commands.length, 1);
    assert.equal(c.getCollectData, undefined);
    assert.equal(c.getInfo, undefined);
  } finally {
    const r = await c.close();
    assert.equal(r.nativeAcquisitionStopped, false);
    assert.equal(r.discardedPackets, 0);
  }
});
test("each explicit control uses independent01/02/04/05 acknowledgement and raw receipt, with stable snapshots", async () => {
  const f = ecnStreamPeer({
      respond: (q) =>
        [1, 2, 4, 5].includes(q.command) ? Uint8Array.of(99, 255) : undefined,
    }),
    c = createViatomEcnStream(f.options);
  try {
    await c.ready;
    for (const [method, command, name] of [
      ["startRtData", 1, "start-rt-data"],
      ["startCollect", 4, "start-collect"],
      ["stopRtData", 2, "stop-rt-data"],
      ["stopCollect", 5, "stop-collect"],
    ]) {
      const r = await c[method]();
      assert.equal(r.control, name);
      assert.equal(r.frame.command, command);
      assert.equal(r.acknowledgement, "native-status-1");
      assert.equal(r.frame.status, 1);
      assert.deepEqual([...r.frame.payload], [99, 255]);
      assert.equal(r.source.targetUserId, "fixture-owner");
      assert.equal(r.clock.timeMs, r.frame.receivedTimeMs);
      r.frame.payload.fill(0);
      assert.deepEqual(
        [
          ...c.metadata().controls[command <= 2 ? "realtime" : "collection"]
            .frame.payload,
        ],
        [99, 255],
      );
    }
    assert.deepEqual(
      f.commands.map((q) => q.command),
      [3, 1, 4, 2, 5],
    );
    assert.ok(f.commands.every((q) => q.payload.length === 0));
    const m = c.metadata();
    m.controls.realtime.frame.raw.fill(0);
    assert.equal(c.metadata().controls.realtime.frame.raw[0], 165);
  } finally {
    const r = await c.close();
    assert.equal(r.controls.realtime.control, "stop-rt-data");
    assert.equal(r.controls.collection.control, "stop-collect");
    assert.equal(r.nativeAcquisitionStopped, false);
  }
});
test("explicit startup snapshots nested effects and requests realtime then collection exactly once", async () => {
  const f = ecnStreamPeer(),
    startup = { realtime: true, collection: true },
    c = createViatomEcnStream({ ...f.options, startup });
  startup.realtime = false;
  startup.collection = false;
  try {
    await c.ready;
    assert.deepEqual(
      f.commands.map((q) => q.command),
      [3, 1, 4],
    );
    assert.equal(c.metadata().controls.collection.control, "start-collect");
  } finally {
    await c.close();
    assert.deepEqual(
      f.commands.map((q) => q.command),
      [3, 1, 4],
    );
  }
});
test("fragmented06/08 before,during and after ACK preserve FIFO, signed views, independent source counters and receipt time", async () => {
  const f = ecnStreamPeer({
      respond: (q) => {
        if (q.command === 1) {
          f.push(6, ecnLive(), { sequence: 77 });
          return new Uint8Array();
        }
        if (q.command === 2) {
          f.push(8, ecnLive(1, 3), { sequence: 88 });
          return new Uint8Array();
        }
      },
    }),
    c = createViatomEcnStream(f.options);
  try {
    await c.ready;
    await c.startRtData();
    f.push(8, ecnLive(1, 2), { sequence: 0 });
    await c.stopRtData();
    f.push(6, ecnLive(1, 1), { sequence: 44 });
    const rows = [];
    for (let i = 0; i < 4; i++) rows.push(await c.read());
    assert.deepEqual(
      rows.map((r) => r.kind),
      ["ecn-live", "ecn-collect", "ecn-collect", "ecn-live"],
    );
    assert.deepEqual(
      rows.map((r) => r.index),
      [0, 1, 2, 3],
    );
    assert.deepEqual(
      rows.map((r) => r.frame.sequence),
      [77, 0, 88, 44],
    );
    assert.equal(rows[0].clock.timeMs, 1793300000000);
    assert.equal(rows[0].clockBasis, "host-receipt");
    assert.ok(rows[0].data.wave.sdkSignedValues instanceof Int8Array);
    assert.equal(c.stats().polls, 0);
    assert.equal(c.stats().deliveredPackets, 4);
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(await c.read(), null);
    assert.deepEqual(
      f.commands.map((q) => q.command),
      [3, 1, 2],
    );
  } finally {
    await c.close();
  }
});
test("frame and exact backing-byte queue limits fail closed without overwriting and release retained packets", async () => {
  for (const limit of [
    { maxQueuedPackets: 1 },
    { maxQueuedBytes: ecnLive().length * 3 + 8 },
  ]) {
    const f = ecnStreamPeer(),
      c = createViatomEcnStream({ ...f.options, ...limit });
    await c.ready;
    f.push();
    assert.equal(c.stats().queuedPackets, 1);
    f.push();
    assert.equal(c.closed, true);
    await assert.rejects(c.read(), code("capacity"));
    const r = await c.close();
    assert.equal(r.discardedPackets, 1);
    assert.equal(c.stats().queuedPackets, 0);
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(f.state.closeCalls, 1);
  }
  const f = ecnStreamPeer(),
    c = createViatomEcnStream({ ...f.options, maxQueuedBytes: 1 });
  await c.ready;
  f.push();
  await assert.rejects(c.read(), code("capacity"));
  await c.close();
  assert.equal(c.stats().pushedPackets, 0);
});
test("large idle burst uses bounded FIFO without drop/copy-shift, polls or per-packet pending promises", async () => {
  const f = ecnStreamPeer(),
    c = createViatomEcnStream({
      ...f.options,
      maxQueuedPackets: 1024,
      maxQueuedBytes: 1048576,
    });
  try {
    await c.ready;
    for (let i = 0; i < 1024; i++)
      f.push(i % 2 ? 8 : 6, ecnLive(1, 1), { sequence: i & 255, fragment: 22 });
    assert.equal(c.stats().queuedPackets, 1024);
    assert.equal(c.stats().queuedBytes, 1024 * (14 * 3 + 8));
    for (let i = 0; i < 1024; i++) {
      const r = await c.read();
      assert.equal(r.index, i);
      assert.equal(r.frame.sequence, i & 255);
    }
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(f.commands.length, 1);
  } finally {
    await c.close();
  }
});
test("pushes interleave with state/diagnosis/files without satisfying unrelated command replies", async () => {
  const f = ecnStreamPeer({
      respond: (q) => {
        if ([3, 7, 241, 242, 243, 244].includes(q.command))
          f.push(6, ecnLive(1, 1));
      },
    }),
    c = createViatomEcnStream({ ...f.options, maxQueuedPackets: 32 });
  try {
    await c.ready;
    assert.equal((await c.getState()).data.durationRaw, 0x9234);
    assert.deepEqual((await c.getDiagnosisResult()).data.diagnoses, [
      "reported-text",
    ]);
    assert.equal((await c.listFiles()).files.length, 2);
    assert.deepEqual((await c.readFile("record.dat")).bytes, ecnFile);
    assert.ok(c.stats().queuedPackets >= 9);
    const r = await c.read();
    assert.equal(r.index, 0);
    assert.equal(r.frame.command, 6);
    assert.equal(c.stats().polls, 2);
  } finally {
    assert.equal((await c.close()).fileReadClosed, true);
  }
});
test("busy lease protects controls and reads; abort rejects held ACK with no automatic stop writes", async () => {
  const f = ecnStreamPeer({
      respond: (q) => (q.command === 4 ? { noReply: true } : undefined),
    }),
    abort = new AbortController(),
    c = createViatomEcnStream({ ...f.options, signal: abort.signal });
  await c.ready;
  const pending = c.startCollect();
  await assert.rejects(c.read(), code("busy"));
  await assert.rejects(c.stopRtData(), code("busy"));
  abort.abort();
  await assert.rejects(pending, code("aborted"));
  const r = await c.close();
  assert.equal(r.controls.collection, null);
  assert.equal(r.nativeAcquisitionStopped, false);
  assert.deepEqual(
    f.commands.map((q) => q.command),
    [3, 4],
  );
});
test("bad control statuses,timeouts and malformed or unrelated pushes never produce successful controls/data", async () => {
  for (const status of [0, 2, 242]) {
    const f = ecnStreamPeer({
        respond: (q) =>
          q.command === 1 ? { payload: new Uint8Array(), status } : undefined,
      }),
      c = createViatomEcnStream(f.options);
    await c.ready;
    await assert.rejects(c.startRtData(), code("device"));
    assert.equal((await c.close()).controls.realtime, null);
  }
  const held = ecnStreamPeer({
      respond: (q) => (q.command === 5 ? { noReply: true } : undefined),
    }),
    timeout = createViatomEcnStream({ ...held.options, timeoutMs: 10 });
  await timeout.ready;
  await assert.rejects(timeout.stopCollect(), code("deadline"));
  await timeout.close();
  for (const [command, payload, status] of [
    [6, ecnLive().slice(0, -1), 1],
    [8, ecnLive(), 2],
    [99, new Uint8Array(), 1],
  ]) {
    const f = ecnStreamPeer(),
      c = createViatomEcnStream(f.options);
    await c.ready;
    f.push(command, payload, { status });
    await assert.rejects(c.read(), (e) => e instanceof ViatomError);
    await c.close();
    assert.equal(c.stats().pushedPackets, 0);
  }
});
test("common stream ECG/activity use pushed06/08 with no native demand poll; native API retains controls", async () => {
  const f = ecnStreamPeer(),
    d = createHealthApi({
      board: viatomEcnStreamDevice(
        { ecg: true, activity: true, events: true, profile: true },
        f.options,
      ),
    }).device("board");
  try {
    await d.start({});
    await d.api.connection().startRtData();
    f.push(8, ecnLive());
    const r = await d.getEcg();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.kind, "ecn-collect");
    assert.deepEqual(
      [...r.data.ecg.values],
      [0, 67, 134, 201, 12, 79, 146, 213],
    );
    f.push(6, ecnLive(0, 0));
    assert.equal((await d.getActivity()).data.activity.durationRaw, 0x9234);
    assert.equal(
      (await d.getProfile()).data.profile.profile,
      "ecn-sdk139-stream",
    );
    assert.deepEqual((await d.getEvents()).data.events.diagnoses, [
      "reported-text",
    ]);
    assert.deepEqual(
      f.commands.map((q) => q.command),
      [3, 1, 7],
    );
  } finally {
    await d.disconnect();
  }
});
test("empty common queue backs off and consumer abort closes/discards without implicit stop", async () => {
  const f = ecnStreamPeer(),
    d = createHealthApi({
      board: viatomEcnStreamDevice({ ecg: true }, f.options),
    }).device("board");
  await d.start({});
  const pending = d.getEcg();
  const timer = setTimeout(() => f.push(), 25);
  try {
    assert.equal((await pending).status, "ok");
    assert.ok(d.api.stats().emptyPulls >= 1);
    assert.equal(f.commands.length, 1);
  } finally {
    clearTimeout(timer);
    await d.disconnect();
  }
  const other = ecnStreamPeer(),
    board = createHealthApi({
      board: viatomEcnStreamDevice({ ecg: true }, other.options),
    }).device("board");
  await board.start({});
  const controller = new AbortController(),
    r = board.getEcg({ signal: controller.signal });
  controller.abort();
  const result = await r;
  assert.notEqual(result.status, "ok");
  await board.disconnect();
  assert.equal(other.state.closeCalls, 1);
  assert.deepEqual(
    other.commands.map((q) => q.command),
    [3],
  );
});
test("queue policy/startup effects reject before transport and stream/demand profiles cannot be silently swapped", () => {
  const f = ecnStreamPeer();
  for (const patch of [
    { maxQueuedPackets: 0 },
    { maxQueuedPackets: 4097 },
    { maxQueuedBytes: 0 },
    { maxQueuedBytes: 67108865 },
    { startup: {} },
    { startup: { realtime: false } },
    { startup: { unknown: true } },
  ])
    assert.throws(
      () => createViatomEcnStream({ ...f.options, ...patch }),
      code("input"),
    );
  assert.equal(f.commands.length, 0);
  assert.throws(() => createViatomEcn(f.options), code("input"));
  assert.throws(
    () => createViatomEcnStream({ ...f.options, profile: "ecn-sdk139-demand" }),
    code("input"),
  );
  assert.throws(
    () =>
      createViatomEcn({
        ...f.options,
        profile: "ecn-sdk139-demand",
        startup: { realtime: true },
      }),
    code("input"),
  );
});
test("explicit stream uses same exact granted BLE/Capacitor route and owns close", async () => {
  const peer = ecnStreamPeer(),
    g = gattFixture("oxy2", viatomEcnGatt, { peer }),
    c = createViatomEcnStream({
      ...peer.options,
      openLink: undefined,
      device: g.device,
      startup: { realtime: true },
    });
  try {
    await c.ready;
    peer.push();
    assert.equal((await c.read()).data.wave.channels, 2);
    assert.deepEqual(g.requested, [
      viatomEcnGatt.service,
      viatomEcnGatt.command,
      viatomEcnGatt.response,
    ]);
  } finally {
    await c.close();
  }
  assert.equal(g.device.gatt.connected, false);
});

test("partial startup preserves successful command evidence without compensating measurement writes", async () => {
  const f = ecnStreamPeer({
      respond: (q) =>
        q.command === 4 ? { payload: Uint8Array.of(9), status: 2 } : undefined,
    }),
    c = createViatomEcnStream({
      ...f.options,
      startup: { realtime: true, collection: true },
    });
  await assert.rejects(c.ready, code("device"));
  const closed = await c.close();
  assert.equal(closed.controls.realtime.control, "start-rt-data");
  assert.equal(closed.controls.collection, null);
  assert.equal(closed.nativeAcquisitionStopped, false);
  assert.deepEqual(
    f.commands.map((q) => q.command),
    [3, 1, 4],
  );
  assert.equal(f.state.closeCalls, 1);
});
test("demand and stream facades share the canonical link lease and preserve a current owner", async () => {
  const f = ecnStreamPeer(),
    stream = createViatomEcnStream(f.options);
  await stream.ready;
  const demand = createViatomEcn({
    ...f.options,
    profile: "ecn-sdk139-demand",
  });
  await assert.rejects(demand.ready, code("ownership"));
  await demand.close();
  assert.equal(f.state.closeCalls, 0);
  assert.equal(stream.closed, false);
  f.push();
  assert.equal((await stream.read()).kind, "ecn-live");
  await stream.close();
  assert.equal(f.state.closeCalls, 1);
});
