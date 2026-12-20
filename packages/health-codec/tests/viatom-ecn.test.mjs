import test from "node:test";
import assert from "node:assert/strict";
import {
  createViatomEcn,
  viatomEcnDevice,
  viatomEcnGatt,
  decodeViatomEcnState,
  decodeViatomEcnLive,
  decodeViatomEcnDiagnosis,
  decodeViatomEcnFileList,
  encodeViatomEcnFileName,
} from "../dist/local/viatom/ecn.js";
import {
  createViatomEcn as rootCreate,
  decodeViatomEcnLive as rootDecode,
  ViatomError,
  createViatomDecoder,
  encodeViatomRequest,
} from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  ecnPeer,
  ecnLive,
  ecnState,
  ecnList,
  ecnFile,
} from "./fixtures/viatom-ecn.mjs";
import { reply, gattFixture, crc } from "./fixtures/viatom.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
const text = (s) => new TextEncoder().encode(s);
test("canonical isolated and aggregate ECN exports share identity; state retains all fields without units", () => {
  assert.equal(rootCreate, createViatomEcn);
  assert.equal(rootDecode, decodeViatomEcnLive);
  const bytes = ecnState(),
    r = decodeViatomEcnState(bytes);
  assert.equal(r.state, 255);
  assert.equal(r.durationRaw, 0x9234);
  assert.equal(r.mode, 254);
  assert.equal(r.durationUnit, null);
  assert.deepEqual(r.reserved, bytes.slice(4));
  bytes.fill(0);
  assert.equal(r.raw[0], 255);
  for (const n of [0, 1, 2, 3])
    assert.throws(
      () => decodeViatomEcnState(new Uint8Array(n)),
      code("format"),
    );
});
test("channel-major byte dimensions preserve all256 native bit patterns and signed SDK view", () => {
  for (const [channels, points] of [
    [1, 256],
    [2, 128],
    [4, 64],
    [255, 1],
    [0, 65535],
    [255, 0],
  ]) {
    const bytes = ecnLive(channels, points);
    for (let i = 13; i < bytes.length; i++) bytes[i] = (i - 13) & 255;
    const r = decodeViatomEcnLive(bytes);
    assert.equal(r.wave.channels, channels);
    assert.equal(r.wave.pointsPerChannel, points);
    assert.equal(r.wave.values.buffer, r.wave.sdkSignedValues.buffer);
    assert.equal(r.wave.unit, "native-count");
    assert.equal(r.wave.sampleRateHz, null);
    for (let i = 0; i < channels * points; i++) {
      assert.equal(r.wave.values[i], i & 255);
      assert.equal(r.wave.sdkSignedValues[i], ((i & 255) << 24) >> 24);
    }
    bytes.fill(0);
    if (r.wave.values.length > 1) assert.equal(r.wave.values[1], 1);
  }
  const b = ecnLive();
  assert.throws(() => decodeViatomEcnLive(b.slice(0, -1)), code("format"));
  assert.throws(
    () => decodeViatomEcnLive(new Uint8Array([...b, 0])),
    code("format"),
  );
  assert.throws(() => decodeViatomEcnLive(b, 13), code("capacity"));
});
test("strict bounded JSON retains future entries, exact source text and inert prototype keys", () => {
  const b = text(
      '{"DiagnosisResult":["reported",{"unknown":2},null],"__proto__":{"polluted":true}}',
    ),
    r = decodeViatomEcnDiagnosis(b);
  assert.equal(r.diagnoses, null);
  assert.deepEqual(r.entries, ["reported", { unknown: 2 }, null]);
  assert.equal(Object.hasOwn(r.json, "__proto__"), true);
  assert.equal({}.polluted, undefined);
  assert.deepEqual(r.raw, b);
  assert.deepEqual(
    decodeViatomEcnDiagnosis(text('{"DiagnosisResult":["a","b"]}')).diagnoses,
    ["a", "b"],
  );
  for (const s of [
    "{}",
    "[]",
    "null",
    '{"DiagnosisResult":2}',
    '{"DiagnosisResult":[]}\0',
    '{"DiagnosisResult":[1e400]}',
  ])
    assert.throws(() => decodeViatomEcnDiagnosis(text(s)), code("format"));
  assert.throws(
    () => decodeViatomEcnDiagnosis(Uint8Array.of(0xff, 0xff)),
    code("format"),
  );
  assert.throws(
    () =>
      decodeViatomEcnDiagnosis(
        text(JSON.stringify({ DiagnosisResult: Array(257).fill("x") })),
      ),
    code("capacity"),
  );
  assert.throws(
    () =>
      decodeViatomEcnDiagnosis(
        text(
          '{"DiagnosisResult":[' + "[".repeat(33) + "0" + "]".repeat(33) + "]}",
        ),
      ),
    code("capacity"),
  );
  assert.throws(
    () => decodeViatomEcnDiagnosis(text('{"DiagnosisResult":[]}'), 2),
    code("capacity"),
  );
});
test("UTF8 file slots round trip exactly without ASCII fallback, truncation or path/name repair", () => {
  const names = ["record.dat", "测量.dat", "1234567890123456", " a b "],
    r = decodeViatomEcnFileList(ecnList(names));
  assert.deepEqual(
    r.map((v) => v.name),
    names,
  );
  for (const entry of r) {
    const encoded = encodeViatomEcnFileName(entry.name);
    assert.equal(encoded.length, 20);
    assert.deepEqual(encoded.slice(0, 16), entry.raw);
    assert.deepEqual([...encoded.slice(16)], [0, 0, 0, 0]);
  }
  const max = decodeViatomEcnFileList(ecnList(Array(255).fill("x")));
  assert.equal(max.length, 255);
  for (const name of [
    "",
    " ",
    ".",
    "..",
    "../a",
    "a/b",
    "a\\b",
    "a\0b",
    "12345678901234567",
    "测".repeat(6),
    "\ud800",
  ])
    assert.throws(() => encodeViatomEcnFileName(name), code("input"));
  const bad = ecnList(["x"]);
  bad[3] = 9;
  assert.throws(() => decodeViatomEcnFileList(bad), code("format"));
  assert.throws(
    () => decodeViatomEcnFileList(ecnList().slice(0, -1)),
    code("format"),
  );
});
test("all envelope fragment boundaries and independent CRC enforce exact command/counter/layout", () => {
  const wire = reply("ecn", 6, 254, ecnLive());
  for (let i = 1; i < wire.length; i++) {
    const d = createViatomDecoder("ecn");
    const r = [...d.push(wire.slice(0, i)), ...d.push(wire.slice(i))];
    assert.equal(r.length, 1);
    assert.equal(r[0].family, "ecn");
    assert.deepEqual(r[0].payload, ecnLive());
  }
  assert.deepEqual(
    encodeViatomRequest("ecn", 3, 0),
    reply("ecn", 3, 0, new Uint8Array(), 0),
  );
  const corrupt = wire.slice();
  corrupt[corrupt.length - 1] ^= 1;
  assert.throws(() => createViatomDecoder("ecn").push(corrupt), code("format"));
});
test("readonly startup/state/live/collect/diagnosis preserve selection, raw frames and host receipt", async () => {
  const f = ecnPeer(),
    c = createViatomEcn(f.options);
  try {
    await c.ready;
    assert.deepEqual(
      f.commands.map((q) => q.command),
      [3],
    );
    const m = c.metadata();
    assert.equal(m.sdkModelId, 110);
    assert.equal(m.identity, "selected-link-no-native-serial");
    m.startupState.raw.fill(0);
    assert.equal(c.metadata().startupState.raw[0], 255);
    const live = await c.read(),
      collect = await c.getCollectData(),
      state = await c.getState(),
      diagnosis = await c.getDiagnosisResult();
    assert.equal(live.kind, "ecn-live");
    assert.equal(collect.kind, "ecn-collect");
    assert.equal(state.kind, "ecn-state");
    assert.equal(diagnosis.kind, "ecn-diagnosis");
    assert.deepEqual(diagnosis.data.diagnoses, ["reported-text"]);
    assert.equal(live.source.deviceId, "selected");
    assert.equal(live.source.targetUserId, "fixture-owner");
    assert.equal(live.frame.command, 6);
    assert.equal(live.clockBasis, "host-receipt");
    assert.equal(live.clock.timeMs, live.frame.receivedTimeMs);
    assert.deepEqual(
      f.commands.map((q) => q.command),
      [3, 6, 8, 3, 7],
    );
    assert.deepEqual(
      f.commands.map((q) => q.sequence),
      [0, 1, 2, 3, 4],
    );
    assert.ok(f.commands.every((q) => q.payload.length === 0));
    assert.equal(c.getInfo, undefined);
    assert.equal(c.startRtData, undefined);
  } finally {
    const r = await c.close();
    assert.equal(r.nativeAcquisitionStopped, false);
    assert.equal(r.fileReadClosed, null);
  }
});
test("opaque F2-F4 file downloads use exact UTF8 names, absolute offsets and awaited chunk observations", async () => {
  const f = ecnPeer(),
    c = createViatomEcn(f.options);
  try {
    await c.ready;
    assert.deepEqual(
      (await c.listFiles()).files.map((v) => v.name),
      ["record.dat", "测量.dat"],
    );
    const seen = [],
      file = await c.readFile("测量.dat", {
        onChunk: async (r) => {
          seen.push(r.offset);
          assert.equal(r.family, "ecn");
        },
      });
    assert.deepEqual(file.bytes, ecnFile);
    assert.deepEqual(seen, [0, 3, 6, 9]);
    assert.deepEqual(
      f.commands.find((q) => q.command === 242).payload,
      encodeViatomEcnFileName("测量.dat"),
    );
    assert.equal(f.commands.at(-1).command, 244);
    assert.equal(file.complete, true);
  } finally {
    assert.equal((await c.close()).fileReadClosed, true);
  }
});
test("file policy rejects malformed size/oversized data and still sends END after opened transfer", async () => {
  for (const bad of [
    Uint8Array.of(10, 0, 0),
    Uint8Array.of(10, 0, 0, 0, 0),
    Uint8Array.of(255, 255, 255, 127),
  ]) {
    const f = ecnPeer({
        respond: (q) => (q.command === 242 ? bad : undefined),
      }),
      c = createViatomEcn(f.options);
    try {
      await c.ready;
      await assert.rejects(c.readFile("x"), (e) => e instanceof ViatomError);
      assert.equal(f.commands.at(-1).command, 244);
    } finally {
      await c.close();
    }
  }
});
test("common selected getters retain native shapes and share one cursor with empty-wave backoff", async () => {
  let polls = 0;
  const f = ecnPeer({
    respond: (q) =>
      q.command === 6 && ++polls === 1 ? ecnLive(0, 0) : undefined,
  });
  const d = createHealthApi({
    board: viatomEcnDevice(
      { ecg: true, activity: true, events: true, profile: true },
      f.options,
    ),
  }).device("board");
  try {
    await d.start({});
    const r = await d.getEcg();
    assert.equal(r.status, "ok");
    assert.deepEqual(r.data.ecg.values, ecnLive().slice(13));
    assert.equal(r.raw.index, 1);
    assert.equal(d.api.stats().emptyPulls, 1);
    assert.equal((await d.getActivity()).data.activity.mode, 254);
    assert.deepEqual((await d.getEvents()).data.events.diagnoses, [
      "reported-text",
    ]);
    assert.equal((await d.getProfile()).data.profile.sdkModelId, 110);
    assert.equal(d.api.connection().getInfo, undefined);
  } finally {
    await d.disconnect();
  }
});
test("mapping/policy/transport selection rejects guessing and source retargeting after construction", async () => {
  const f = ecnPeer();
  for (const patch of [
    { profile: "other" },
    { responseCounter: undefined },
    { expectedSerial: "x" },
    { calibration: "native-counts" },
  ])
    assert.throws(
      () => createViatomEcn({ ...f.options, ...patch }),
      code("input"),
    );
  assert.throws(
    () => viatomEcnDevice({ heartRate: true }, f.options),
    code("input"),
  );
  assert.throws(() => viatomEcnDevice({}, f.options), code("input"));
  const source = { ...f.options.source },
    options = { ...f.options, source },
    definition = viatomEcnDevice({ ecg: true }, options);
  source.targetUserId = "retarget";
  options.expectedDeviceId = "changed";
  const d = createHealthApi({ board: definition }).device("board");
  try {
    await d.start({});
    assert.equal((await d.getEcg()).raw.source.targetUserId, "fixture-owner");
  } finally {
    await d.disconnect();
  }
});
test("owned BLE/Capacitor connection requests exact reviewed ECN characteristics and disconnects", async () => {
  const peer = ecnPeer(),
    g = gattFixture("oxy2", viatomEcnGatt, { peer }),
    c = createViatomEcn({
      ...peer.options,
      openLink: undefined,
      device: g.device,
    });
  try {
    await c.ready;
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
test("busy operation, command status, abort and payload bounds use shared lifecycle and close once", async () => {
  const f = ecnPeer({
      respond: (q) => (q.command === 6 ? { noReply: true } : undefined),
    }),
    controller = new AbortController(),
    c = createViatomEcn({ ...f.options, signal: controller.signal });
  await c.ready;
  const pending = c.read();
  await assert.rejects(c.getState(), code("busy"));
  controller.abort();
  await assert.rejects(pending, code("aborted"));
  await c.close();
  assert.equal(f.state.closeCalls, 1);
  for (const patch of [
    {
      respond: (q) =>
        q.command === 6 ? { payload: ecnLive(), status: 2 } : undefined,
    },
    { badCrc: true },
  ]) {
    const f = ecnPeer(patch),
      c = createViatomEcn(f.options);
    try {
      await c.ready;
      await assert.rejects(c.read(), (e) => e instanceof ViatomError);
    } catch (e) {
      assert.ok(e instanceof ViatomError);
    } finally {
      await c.close();
    }
  }
  const small = ecnPeer(),
    bounded = createViatomEcn({ ...small.options, maxPayloadBytes: 13 });
  await bounded.ready;
  await assert.rejects(bounded.read(), code("capacity"));
  await bounded.close();
});
test("unrequested push data is rejected; no automatic start/stop or push fallback", async () => {
  const f = ecnPeer(),
    c = createViatomEcn(f.options);
  await c.ready;
  f.state.notifications(reply("ecn", 6, 99, ecnLive()));
  assert.equal(c.closed, true);
  await assert.rejects(c.read(), (e) => e instanceof ViatomError);
  await c.close();
  assert.deepEqual(
    f.commands.map((q) => q.command),
    [3],
  );
});
test("explicit counter policy preserves peer counters or rejects a mismatch without guessing", async () => {
  for (const policy of ["echo-request", "preserve"]) {
    const f = ecnPeer(),
      subscribe = f.link.subscribe;
    f.link.subscribe = async (fn) =>
      subscribe((bytes) => {
        // Coalesce the intentionally fragmented source reply before changing its counter.
        parts.push(...bytes);
        if (parts.length < 7) return;
        const n = parts[5] | (parts[6] << 8);
        if (parts.length < n + 8) return;
        const wire = Uint8Array.from(parts.splice(0));
        wire[4] = 255;
        wire[wire.length - 1] = crc(wire.subarray(0, -1));
        fn(wire);
      });
    const parts = [],
      c = createViatomEcn({ ...f.options, responseCounter: policy });
    try {
      if (policy === "echo-request")
        await assert.rejects(c.ready, code("ownership"));
      else {
        await c.ready;
        assert.equal((await c.read()).frame.sequence, 255);
        assert.equal(c.metadata().responseCounter, "preserve");
      }
    } finally {
      await c.close();
    }
  }
});
test("request counter wraps at254 without255 and idle native sessions never poll", async () => {
  const f = ecnPeer(),
    c = createViatomEcn(f.options);
  try {
    await c.ready;
    await new Promise((resolve) => setTimeout(resolve, 15));
    assert.equal(f.commands.length, 1);
    for (let i = 0; i < 255; i++) await c.getState();
    assert.deepEqual(
      f.commands.slice(-3).map((q) => q.sequence),
      [253, 254, 0],
    );
    assert.equal(c.stats().polls, 255);
  } finally {
    const first = c.close();
    assert.equal(c.close(), first);
    await first;
    assert.equal(f.state.closeCalls, 1);
  }
});
test("empty diagnosis backoff, JSON node budget, state truncation and selected link id are explicit", async () => {
  let reads = 0;
  const f = ecnPeer({
      respond: (q) =>
        q.command === 7 && ++reads === 1
          ? text('{"DiagnosisResult":[]}')
          : undefined,
    }),
    d = createHealthApi({
      board: viatomEcnDevice({ events: true }, f.options),
    }).device("board");
  try {
    await d.start({});
    assert.equal((await d.getEvents()).status, "ok");
    assert.equal(d.api.stats().emptyPulls, 1);
  } finally {
    await d.disconnect();
  }
  assert.throws(
    () =>
      decodeViatomEcnDiagnosis(
        text(
          JSON.stringify({ DiagnosisResult: [], extra: Array(4100).fill(0) }),
        ),
        65535,
      ),
    code("capacity"),
  );
  const wrong = ecnPeer(),
    c = createViatomEcn({ ...wrong.options, expectedDeviceId: "another" });
  await assert.rejects(c.ready, code("ownership"));
  await c.close();
  const tail = ecnPeer({
      respond: (q) =>
        q.command === 3 ? ecnState().slice(0,3) : undefined,
    }),
    bad = createViatomEcn(tail.options);
  await assert.rejects(bad.ready, code("format"));
  await bad.close();
});
