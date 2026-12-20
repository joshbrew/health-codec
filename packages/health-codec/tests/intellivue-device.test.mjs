import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  openIntellivueFeed,
  intellivueDevice,
  decodeIntellivueDataExport,
} from "../dist/clinical/intellivue.js";
import { connectMoticonUdp } from "../dist/local/moticon.js";
import { layout as moticonLayout } from "./fixtures/moticon.mjs";
import {
  feedOptions,
  source,
  packet,
  packetPort,
} from "./fixtures/intellivue-feed.mjs";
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
  context,
  observation,
  pollPayload,
} from "./fixtures/intellivue.mjs";
import {
  metadataWire,
  attributePacket,
} from "./fixtures/intellivue-metadata.mjs";
const error = (c) => (e) => e.code === c;
function device(mapping, f, extra = {}) {
  return createHealthApi({
    monitor: intellivueDevice(mapping, {
      connect: (_input, signal) =>
        openIntellivueFeed({
          ...feedOptions,
          ...extra,
          signal,
          openDatagrams: () => f.port,
        }),
    }),
  }).device("monitor");
}
test("native authorized packet setup is idle and preserves exact raw/source/host receipt/local index", async () => {
  const bytes = packet(),
    f = packetPort([bytes]),
    s = await openIntellivueFeed({
      ...feedOptions,
      openDatagrams: () => f.port,
    });
  try {
    assert.equal(f.reads(), 0);
    assert.equal(s.metadata().mode, "passive-authorized-packets");
    const r = await s.read();
    bytes.fill(0);
    assert.equal(r.frame.raw[0], 225);
    assert.equal(r.source.targetUserId, source.targetUserId);
    assert.equal(r.receivedTimeMs, 123);
    assert.equal(r.receivedDatagramIndex, 0);
    assert.equal(r.peer.port, 24105);
    assert.deepEqual(s.stats(), { datagrams: 1, packets: 1 });
  } finally {
    assert.deepEqual(await s.close(), {
      forced: false,
      portClosed: true,
      nativeAcquisitionStopped: false,
    });
  }
});
test("selected heart-rate and activity/profile share one cursor with raw native value identity", async () => {
  const f = packetPort([packet(), packet()]),
    d = device(
      {
        heartRate: { kind: "numeric", physioIds: [0x4182] },
        activity: true,
        profile: true,
      },
      f,
    );
  try {
    await d.start({});
    const p = await d.getProfile();
    assert.equal(p.data.profile.contextId, 2);
    assert.equal(f.reads(), 0);
    const r = await d.getHeartRate();
    assert.equal(r.status, "ok");
    const record = r.data.heartRate.records[0];
    assert.equal(record.contextId, 7);
    assert.equal(record.handle, 11);
    assert.equal(record.value.unitCode, 0x0aa0);
    assert.equal(record.value.value.value, 32);
    assert.equal(record.value, record.attribute.value);
    assert.equal(
      record.attribute,
      r.raw.frame.command.poll.contexts[0].observations[0].attributes[0],
    );
    const all = await d.getActivity();
    assert.equal(all.data.activity, all.raw);
    assert.equal(all.raw.receivedDatagramIndex, 1);
    assert.equal((await d.getSleep()).status, "unsupported");
  } finally {
    await d.disconnect();
    assert.equal(d.api.lastCloseResult.nativeAcquisitionStopped, false);
  }
});
test("ECG selector keeps encoded bytes and all quality bits;no calibration or validity filter", async () => {
  const poll = pollPayload({
      contexts: [
        context(
          observation(
            attr(2414, wave(Uint8Array.of(255, 0, 128), 0x8800)),
            attr(2384, numeric(0x00800000, 0x8000)),
          ),
        ),
      ],
    }),
    bytes = packet({
      payload: join(object(), u16(61755), u16(poll.length), poll),
    }),
    f = packetPort([bytes]),
    d = device(
      {
        ecg: {
          kind: "wave",
          physioIds: [0x102],
          contextIds: [7],
          handles: [11],
        },
      },
      f,
    );
  try {
    await d.start({});
    const r = await d.getEcg();
    assert.equal(r.status, "ok");
    const w = r.data.ecg.records[0].value;
    assert.deepEqual([...w.samples], [255, 0, 128]);
    assert.equal(w.state.invalid, true);
    assert.equal(w.state.testData, true);
    assert.equal(w.samples.buffer, r.raw.frame.raw.buffer);
  } finally {
    await d.disconnect();
  }
});
test("attribute/event selectors preserve full native alarms,contexts and source object handles", async () => {
  const bytes = attributePacket(attr(0x0902, metadataWire("alarms"))),
    f = packetPort([bytes]),
    d = device(
      {
        events: {
          kind: "attributes",
          attributeIds: [0x0902],
          contextIds: [7],
          handles: [9],
        },
      },
      f,
    );
  try {
    await d.start({});
    const r = await d.getEvents();
    assert.equal(r.status, "ok");
    const record = r.data.events.records[0];
    assert.equal(record.value.kind, "alarm-list");
    assert.equal(record.value, record.attribute);
    assert.equal(record.value.alarms[0].info.decoded.priority, 17);
    assert.equal(record.handle, 9);
  } finally {
    await d.disconnect();
  }
});
test("unrelated packets are skipped on demand,unit filtering explicit and skips bounded", async () => {
  const other = packet({ commandType: 999, payload: Uint8Array.of(1) }),
    f = packetPort([other, packet()]),
    d = device(
      {
        heartRate: {
          kind: "numeric",
          physioIds: [0x4182],
          unitCodes: [0x0aa0],
          attributeIds: [2384],
        },
      },
      f,
    );
  try {
    await d.start({});
    const r = await d.getHeartRate();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.receivedDatagramIndex, 1);
    assert.equal(d.api.stats().ignored, 1);
  } finally {
    await d.disconnect();
  }
  const g = packetPort([other, other, other]),
    limited = createHealthApi({
      m: intellivueDevice(
        { heartRate: { kind: "numeric", physioIds: [1] } },
        {
          maxSkippedReadings: 1,
          connect: (_i, signal) =>
            openIntellivueFeed({
              ...feedOptions,
              signal,
              openDatagrams: () => g.port,
            }),
        },
      ),
    }).device("m");
  try {
    await limited.start({});
    assert.notEqual((await limited.getHeartRate()).status, "ok");
    assert.equal(g.port.closed, true);
    assert.equal(g.reads(), 2);
  } finally {
    await limited.disconnect();
  }
});
test("host selector arrays and feed source/options are snapshotted without invoking accessors", async () => {
  const ids = [0x4182],
    f = packetPort([packet()]),
    definition = intellivueDevice(
      { heartRate: { kind: "numeric", physioIds: ids } },
      {
        connect: (_i, signal) =>
          openIntellivueFeed({
            ...feedOptions,
            signal,
            openDatagrams: () => f.port,
          }),
      },
    );
  ids[0] = 0;
  const d = createHealthApi({ m: definition }).device("m");
  try {
    await d.start({});
    assert.equal((await d.getHeartRate()).status, "ok");
  } finally {
    await d.disconnect();
  }
  let getter = false;
  const bad = [0x4182];
  Object.defineProperty(bad, "0", {
    get() {
      getter = true;
      return 0x4182;
    },
  });
  assert.throws(
    () =>
      intellivueDevice(
        { heartRate: { kind: "numeric", physioIds: bad } },
        { connect() {} },
      ),
    error("input"),
  );
  assert.equal(getter, false);
});
test("concrete native connection extra methods remain typed/available under canonical .api", async () => {
  const f = packetPort([packet()]);
  const d = createHealthApi({
    m: intellivueDevice(
      { activity: true },
      {
        connect: async (_input, signal) => {
          const s = await openIntellivueFeed({
            ...feedOptions,
            signal,
            openDatagrams: () => f.port,
          });
          return {
            ...s,
            get closed() {
              return s.closed;
            },
            nativeLabel: () => "host-extra",
          };
        },
      },
    ),
  }).device("m");
  try {
    await d.start({});
    assert.equal(d.api.connection().nativeLabel(), "host-extra");
    assert.equal((await d.getActivity()).status, "ok");
    assert.equal("specific" in d, false);
  } finally {
    await d.disconnect();
  }
});
test("same port cannot be leased twice or acquired through another integration", async () => {
  const f = packetPort(),
    s = await openIntellivueFeed({
      ...feedOptions,
      openDatagrams: () => f.port,
    });
  try {
    await assert.rejects(
      openIntellivueFeed({ ...feedOptions, openDatagrams: () => f.port }),
      error("ownership"),
    );
    await assert.rejects(
      connectMoticonUdp({
        source,
        layout: moticonLayout,
        openDatagrams: () => f.port,
      }),
      error("ownership"),
    );
    assert.equal(f.port.closed, false);
  } finally {
    await s.close();
  }
});
test("native read busy does not cancel admitted read;close settles it and acknowledges port", async () => {
  const f = packetPort(),
    s = await openIntellivueFeed({
      ...feedOptions,
      openDatagrams: () => f.port,
    });
  const read = s.read();
  await assert.rejects(s.read(), error("busy"));
  f.push(packet());
  assert.equal((await read).receivedDatagramIndex, 0);
  const pending = s.read();
  const done = s.close();
  await assert.rejects(pending);
  assert.equal((await done).forced, false);
  assert.equal(s.closed, true);
});
test("active/idle abort and read/setup deadline close owners without background drain", async () => {
  const ac = new AbortController(),
    f = packetPort(),
    s = await openIntellivueFeed({
      ...feedOptions,
      signal: ac.signal,
      openDatagrams: () => f.port,
    });
  const r = s.read();
  ac.abort();
  await assert.rejects(r, error("aborted"));
  assert.equal((await s.close()).forced, false);
  const idle = new AbortController(),
    g = packetPort(),
    c = await openIntellivueFeed({
      ...feedOptions,
      signal: idle.signal,
      openDatagrams: () => g.port,
    });
  idle.abort();
  assert.equal((await c.close()).forced, false);
  assert.equal(g.reads(), 0);
  const h = packetPort(),
    deadline = await openIntellivueFeed({
      ...feedOptions,
      timeoutMs: 10,
      openDatagrams: () => h.port,
    });
  await assert.rejects(deadline.read(), error("deadline"));
  assert.equal((await deadline.close()).forced, false);
  const j = packetPort();
  await assert.rejects(
    openIntellivueFeed({
      ...feedOptions,
      timeoutMs: 10,
      openDatagrams: () => ({
        ...j.port,
        get closed() {
          return j.port.closed;
        },
        ready: new Promise(() => {}),
      }),
    }),
    error("deadline"),
  );
  assert.equal(j.port.closed, true);
});
test("malformed packet,wrong context and packet cap fail visibly and release port", async () => {
  for (const [bytes, opts, code] of [
    [Uint8Array.of(1), {}, "format"],
    [packet(), { contextId: 3 }, "format"],
    [packet(), { maxPacketBytes: 32 }, "capacity"],
  ]) {
    const f = packetPort([bytes]),
      s = await openIntellivueFeed({
        ...feedOptions,
        ...opts,
        openDatagrams: () => f.port,
      });
    await assert.rejects(s.read(), error(code));
    assert.equal((await s.close()).forced, false);
  }
});
test("connector source/progress/raw/header drift is fenced instead of exposed as a valid reading", async () => {
  for (const change of ["source", "index", "raw", "context", "items"]) {
    const f = packetPort([packet()]);
    const d = createHealthApi({
      m: intellivueDevice(
        { activity: true },
        {
          connect: async (_i, signal) => {
            const s = await openIntellivueFeed({
              ...feedOptions,
              signal,
              openDatagrams: () => f.port,
            });
            return {
              ...s,
              get closed() {
                return s.closed;
              },
              metadata: () =>
                change === "items"
                  ? { ...s.metadata(), maxItems: 1 }
                  : s.metadata(),
              async read() {
                const r = await s.read();
                if (change === "source")
                  return {
                    ...r,
                    source: { ...r.source, targetUserId: "changed" },
                  };
                if (change === "index")
                  return { ...r, receivedDatagramIndex: 2 };
                if (change === "raw")
                  return { ...r, frame: structuredClone(r.frame) };
                if (change === "context") r.frame.raw[3] = 3;
                return r;
              },
            };
          },
        },
      ),
    }).device("m");
    try {
      await d.start({});
      assert.notEqual((await d.getActivity()).status, "ok");
      assert.equal(f.port.closed, true);
    } finally {
      await d.disconnect();
    }
  }
});
test("unsupported mappings,hidden options,wrong mode and missing selectors reject before source opening", async () => {
  for (const mapping of [
    {},
    { profile: false },
    { heartRate: true },
    { heartRate: { kind: "numeric", physioIds: [] } },
    { ecg: { kind: "wave", physioIds: [1], unitCodes: [2] } },
    { events: { kind: "attributes", attributeIds: [1], physioIds: [2] } },
    { heartRate: { kind: "numeric", physioIds: [1, 1] } },
  ])
    assert.throws(
      () => intellivueDevice(mapping, { connect() {} }),
      error("input"),
    );
  let opens = 0;
  await assert.rejects(
    openIntellivueFeed({
      ...feedOptions,
      mode: "live",
      openDatagrams: () => {
        opens++;
      },
    }),
    error("input"),
  );
  assert.equal(opens, 0);
});
