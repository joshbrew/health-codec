import test from "node:test";
import assert from "node:assert/strict";
import {
  createViatomAoj20a,
  viatomAoj20aDevice,
  viatomAoj20aGatt,
  createViatomAoj20aDecoder,
  encodeViatomAoj20aRequest,
  decodeViatomAoj20aInfo,
  decodeViatomAoj20aTemperature,
  decodeViatomAoj20aError,
  decodeViatomAoj20aRecord,
} from "../dist/local/viatom/aoj20a.js";
import {
  createViatomAoj20a as rootCreate,
  decodeViatomAoj20aTemperature as rootDecode,
  ViatomError,
} from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import {
  aojPeer,
  aojPacket,
  aojInfo,
  aojTemperature,
  aojRecord,
} from "./fixtures/viatom-aoj20a.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
test("one canonical AOJ factory/decoder and exact readonly request packets", () => {
  assert.equal(createViatomAoj20a, rootCreate);
  assert.equal(decodeViatomAoj20aTemperature, rootDecode);
  for (const [name, wire, payload] of [
    ["info", 213, []],
    ["history", 211, []],
    ["temperature", 209, [0, 0, 0]],
  ])
    assert.deepEqual(
      encodeViatomAoj20aRequest(name),
      aojPacket(wire, Uint8Array.from(payload)),
    );
  for (const bad of ["clock", "delete", "start", undefined])
    assert.throws(() => encodeViatomAoj20aRequest(bad), code("input"));
});
test("all split positions preserve native C1/CE fixed payloads even when header length differs", () => {
  for (const [command, payload, len] of [
    [193, aojTemperature, 0],
    [193, aojTemperature, 255],
    [206, Uint8Array.of(229), 255],
    [197, aojInfo, 3],
    [195, aojRecord(), 8],
    [195, new Uint8Array(), 0],
  ]) {
    const wire = aojPacket(command, payload, len);
    for (let i = 1; i < wire.length; i++) {
      const d = createViatomAoj20aDecoder(),
        frames = [...d.push(wire.slice(0, i)), ...d.push(wire.slice(i))];
      assert.equal(frames.length, 1);
      assert.equal(frames[0].declaredLength, len);
      assert.deepEqual(frames[0].payload, payload);
      assert.deepEqual(frames[0].raw, wire);
    }
  }
  for (const mutate of [
    (b) => (b[0] = 0),
    (b) => (b[1] = 0),
    (b) => (b[b.length - 1] ^= 1),
  ]) {
    const b = aojPacket(193, aojTemperature);
    mutate(b);
    const d = createViatomAoj20aDecoder();
    assert.throws(() => d.push(b), code("format"));
    assert.throws(() => d.push(b), code("closed"));
  }
});
test("all temperature words and modes preserve full precision,SDKfloat view and unknown codes", () => {
  for (let word = 0; word < 65536; word++) {
    const r = decodeViatomAoj20aTemperature(
      Uint8Array.of(word >> 8, word & 255, 255),
    );
    assert.equal(r.temperatureRaw, word);
    assert.equal(r.valueCelsius, word / 100);
    assert.equal(r.sdkValueCelsius, Math.fround(word / 100));
    assert.equal(r.mode, null);
  }
  for (const [mode, name] of [
    [1, "adult-forehead"],
    [2, "child-forehead"],
    [3, "ear"],
    [4, "object"],
    [0, null],
    [255, null],
  ])
    assert.equal(
      decodeViatomAoj20aTemperature(Uint8Array.of(0, 0, mode)).mode,
      name,
    );
});
test("INFO preserves high-nibble battery,unknown low bits and decimal-digit SDK version without serial invention", () => {
  for (let value = 0; value < 256; value++) {
    const r = decodeViatomAoj20aInfo(Uint8Array.of(255, value, value, 9));
    assert.equal(r.mode, null);
    assert.equal(r.batteryLevelRaw, value >>> 4);
    assert.equal(r.batteryUnknownBits, value & 15);
    assert.equal(
      r.batteryPercent,
      value >>> 4 >= 1 && value >>> 4 <= 10 ? (value >>> 4) * 10 : null,
    );
    assert.equal(r.sdkVersion, String(value).split("").join("."));
    assert.equal(r.extension[0], 9);
  }
  const b = aojInfo.slice(),
    r = decodeViatomAoj20aInfo(b);
  b.fill(0);
  assert.equal(r.versionRaw, 255);
  assert.equal(r.sdkVersion, "2.5.5");
  assert.equal(r.serial, undefined);
});
test("history dates preserve minute precision,invalid calendars and record order identifiers", () => {
  const r = decodeViatomAoj20aRecord(aojRecord(255));
  assert.equal(r.year, 2024);
  assert.equal(r.calendarValid, true);
  assert.equal(r.second, undefined);
  assert.equal(r.timeMs, undefined);
  assert.equal(r.clockBasis, "device-civil-minute");
  assert.equal(r.valueCelsius, 37);
  assert.equal(r.numberRaw, 255);
  const extended = decodeViatomAoj20aRecord(
    new Uint8Array([...aojRecord(), 99, 255]),
  );
  assert.deepEqual([...extended.extension], [99, 255]);
  const bad = decodeViatomAoj20aRecord(
    aojRecord(0, { year: 23, month: 2, day: 29, hour: 25 }),
  );
  assert.equal(bad.calendarValid, false);
  assert.equal(bad.day, 29);
  assert.equal(bad.hour, 25);
});
test("error reports preserve all codes and typed source reasons;malformed payloads/shared buffers reject", () => {
  for (let value = 0; value < 256; value++) {
    const r = decodeViatomAoj20aError(Uint8Array.of(value));
    assert.equal(r.codeRaw, value);
    assert.equal(r.reason !== null, value >= 225 && value <= 229);
    assert.equal(r.kind, "device-error");
  }
  for (const [decoder, valid] of [
    [decodeViatomAoj20aInfo, 3],
    [decodeViatomAoj20aTemperature, 3],
    [decodeViatomAoj20aError, 1],
    [decodeViatomAoj20aRecord, 8],
  ]) {
    assert.throws(() => decoder(new Uint8Array(valid - 1)), code("format"));
    assert.throws(
      () => decoder(new Uint8Array(new SharedArrayBuffer(valid))),
      code("input"),
    );
  }
});
test("native INFO-only setup,idle FIFO and passive temperature/error snapshots issue no clock/delete/measurement writes", async () => {
  const f = aojPeer(),
    c = createViatomAoj20a(f.options);
  try {
    await c.ready;
    assert.deepEqual(
      f.requests.map((q) => q.command),
      [213],
    );
    assert.equal(c.metadata().sdkModelId, 18);
    assert.equal(c.metadata().identity, "selected-link-no-native-serial");
    assert.equal(await c.read(), null);
    f.push(193, aojTemperature, { declaredLength: 255 });
    f.push(206, Uint8Array.of(225), { declaredLength: 200 });
    const t = await c.read(),
      e = await c.read();
    assert.equal(t.data.valueCelsius, 37);
    assert.equal(e.data.reason, "ambient-out-of-range");
    assert.equal(t.source.targetUserId, "fixture-owner");
    assert.equal(t.clock.timeMs, 1793300000000);
    assert.equal(t.frame.declaredLength, 255);
    assert.deepEqual([t.index, e.index], [0, 1]);
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(f.requests.length, 1);
  } finally {
    assert.equal((await c.close()).nativeAcquisitionStopped, false);
  }
});
test("explicit D1 accepts next new C1 or CE and never replays a preexisting queued result", async () => {
  for (const error of [false, true]) {
    const f = aojPeer({
        respond: (q, push) => {
          if (error && q.command === 209) {
            push(206, Uint8Array.of(229));
            return false;
          }
        },
      }),
      c = createViatomAoj20a(f.options);
    try {
      await c.ready;
      f.push(193, Uint8Array.of(0, 100, 4));
      const r = await c.requestTemperature();
      assert.equal(r.data.kind, error ? "device-error" : "temperature");
      assert.equal(r.index, 1);
      assert.equal((await c.read()).data.valueCelsius, 1);
      assert.deepEqual(
        f.requests.map((q) => q.command),
        [213, 209],
      );
      assert.deepEqual([...f.requests[1].payload], [0, 0, 0]);
    } finally {
      await c.close();
    }
  }
});
test("complete D3/C3 history retains every native row/frame/end and observers cannot mutate returned records", async () => {
  const f = aojPeer(),
    c = createViatomAoj20a(f.options);
  try {
    await c.ready;
    const seen = [],
      r = await c.readHistory({
        onRecord: async (row, frame) => {
          seen.push(row.numberRaw);
          row.raw.fill(0);
          frame.payload.fill(0);
        },
      });
    assert.deepEqual(seen, [1, 0]);
    assert.equal(r.records.length, 2);
    assert.equal(r.records[0].numberRaw, 1);
    assert.equal(r.records[0].raw[0], 1);
    assert.equal(r.frames[0].payload[0], 1);
    assert.equal(r.end.command, 195);
    assert.equal(r.end.payload.length, 0);
    assert.equal(r.completion, "source-C3-terminator");
    assert.equal(r.complete, true);
    assert.deepEqual(
      f.requests.map((q) => q.command),
      [213, 211],
    );
  } finally {
    await c.close();
  }
});
test("history preserves duplicate/out-of-order numbers,empty history and live/error interleaving", async () => {
  const rows = [aojRecord(255), aojRecord(2), aojRecord(2)],
    f = aojPeer({
      historyRows: rows,
      respond: (q, push) => {
        if (q.command === 211) {
          push(193, aojTemperature);
          push(206, Uint8Array.of(250));
        }
      },
    }),
    c = createViatomAoj20a(f.options);
  try {
    await c.ready;
    assert.deepEqual(
      (await c.readHistory()).records.map((r) => r.numberRaw),
      [255, 2, 2],
    );
    assert.equal((await c.read()).data.kind, "temperature");
    assert.equal((await c.read()).data.codeRaw, 250);
  } finally {
    await c.close();
  }
  const empty = aojPeer({ historyRows: [] }),
    e = createViatomAoj20a(empty.options);
  try {
    await e.ready;
    assert.equal((await e.readHistory({ maxRecords: 0 })).records.length, 0);
  } finally {
    await e.close();
  }
});
test("history rejects count excess,missing completion and callback failure without partial success", async () => {
  for (const options of [
    { history: { maxRecords: 1 } },
    {
      peer: {
        respond: (q, push) => {
          if (q.command === 211) {
            push(195, aojRecord());
            return false;
          }
        },
      },
      history: { timeoutMs: 10 },
    },
    {
      peer: {
        respond: (q, push) => {
          if (q.command === 211) {
            push(195, aojRecord());
            return false;
          }
        },
      },
      history: { timeoutMs: 15 },
    },
    {
      history: {
        onRecord: () => {
          throw Error("synthetic observer");
        },
      },
    },
  ]) {
    const f = aojPeer(options.peer),
      c = createViatomAoj20a(f.options);
    await c.ready;
    await assert.rejects(
      c.readHistory(options.history),
      (e) => e instanceof ViatomError,
    );
    await c.close();
    assert.equal(c.closed, true);
    assert.ok(f.requests.every((q) => q.command !== 212 && q.command !== 210));
  }
});
test("history/measurement busy lease,per-call abort and deadlines release pending readers and owned link", async () => {
  const f = aojPeer({
      respond: (q) => (q.command === 211 ? false : undefined),
    }),
    c = createViatomAoj20a(f.options),
    controller = new AbortController();
  await c.ready;
  const pending = c.readHistory({ signal: controller.signal });
  await assert.rejects(c.requestTemperature(), code("busy"));
  controller.abort();
  await assert.rejects(pending, code("aborted"));
  const result = await c.close();
  assert.equal(result.forced, false);
  assert.equal(f.state.closeCalls, 1);
  const held = aojPeer({
      respond: (q) => (q.command === 209 ? false : undefined),
    }),
    deadline = createViatomAoj20a({ ...held.options, timeoutMs: 10 });
  await deadline.ready;
  await assert.rejects(deadline.requestTemperature(), code("deadline"));
  assert.equal((await deadline.close()).forced, false);
});
test("queue count/byte overflow closes without silent overwrites and releases retained frames", async () => {
  for (const limits of [{ maxQueuedPackets: 1 }, { maxQueuedBytes: 14 }]) {
    const f = aojPeer(),
      c = createViatomAoj20a({ ...f.options, ...limits });
    await c.ready;
    f.push(193, aojTemperature);
    f.push(206, Uint8Array.of(225));
    await assert.rejects(c.read(), code("capacity"));
    assert.equal((await c.close()).discardedPackets, 1);
    assert.equal(c.stats().queuedBytes, 0);
  }
});
test("unknown commands,wrong INFO pin,CRC corruption and owned-link selection errors fail closed", async () => {
  const f = aojPeer(),
    c = createViatomAoj20a({ ...f.options, expectedVersionRaw: 254 });
  await assert.rejects(c.ready, code("ownership"));
  await c.close();
  assert.equal(f.state.closeCalls, 1);
  for (const command of [194, 196, 255]) {
    const p = aojPeer(),
      n = createViatomAoj20a(p.options);
    await n.ready;
    p.push(command, new Uint8Array());
    await assert.rejects(n.read(), code("ownership"));
    await n.close();
  }
  const p = aojPeer(),
    n = createViatomAoj20a({ ...p.options, expectedDeviceId: "other" });
  await assert.rejects(n.ready, code("ownership"));
  await n.close();
});
test("common selected getters return temperature/error variants immediately and cached profile has no poll", async () => {
  const f = aojPeer(),
    d = createHealthApi({
      thermometer: viatomAoj20aDevice(
        { temperature: true, profile: true, events: true },
        f.options,
      ),
    }).device("thermometer");
  try {
    await d.start({});
    assert.equal((await d.getProfile()).data.profile.info.sdkVersion, "2.5.5");
    f.push(193, aojTemperature);
    assert.equal((await d.getTemperature()).data.temperature.valueCelsius, 37);
    f.push(206, Uint8Array.of(229));
    assert.equal(
      (await d.getTemperature()).data.temperature.kind,
      "device-error",
    );
    f.push(206, Uint8Array.of(225));
    assert.equal((await d.getEvents()).data.events.codeRaw, 225);
    assert.equal(d.api.connection().deleteData, undefined);
    assert.equal(f.requests.length, 1);
  } finally {
    await d.disconnect();
  }
});
test("common empty reads back off,policy/source snapshots stay fixed and exact BLE/Capacitor route closes", async () => {
  const f = aojPeer(),
    source = { ...f.options.source },
    d = createHealthApi({
      t: viatomAoj20aDevice({ temperature: true }, { ...f.options, source }),
    }).device("t");
  source.targetUserId = "changed";
  await d.start({});
  const promise = d.getTemperature(),
    timer = setTimeout(() => f.push(193, aojTemperature), 20);
  try {
    const r = await promise;
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.ok(d.api.stats().emptyPulls >= 1);
  } finally {
    clearTimeout(timer);
    await d.disconnect();
  }
  const peer = aojPeer(),
    g = gattFixture("oxy2", viatomAoj20aGatt, { peer }),
    c = createViatomAoj20a({
      ...peer.options,
      openLink: undefined,
      device: g.device,
    });
  try {
    await c.ready;
    assert.equal((await c.requestTemperature()).data.valueCelsius, 37);
    assert.deepEqual(g.requested, [
      viatomAoj20aGatt.service,
      viatomAoj20aGatt.command,
      viatomAoj20aGatt.response,
    ]);
  } finally {
    await c.close();
  }
  assert.equal(g.device.gatt.connected, false);
});
test("invalid mappings/options/history limits reject before writes and readonly factory has no mutation aliases", async () => {
  const f = aojPeer();
  for (const patch of [
    { expectedVersionRaw: 256 },
    { maxQueuedPackets: 0 },
    { maxQueuedBytes: 0 },
    { expectedSerial: "invented" },
    { startup: { clock: true } },
  ])
    assert.throws(
      () => createViatomAoj20a({ ...f.options, ...patch }),
      code("input"),
    );
  assert.throws(
    () => viatomAoj20aDevice({ heartRate: true }, f.options),
    code("input"),
  );
  assert.equal(f.requests.length, 0);
  const c = createViatomAoj20a(f.options);
  try {
    await c.ready;
    await assert.rejects(c.readHistory({ maxRecords: 4097 }), code("input"));
    assert.equal(c.deleteData, undefined);
    assert.equal(c.setTime, undefined);
    assert.equal(c.startMeasurement, undefined);
    assert.equal(f.requests.length, 1);
  } finally {
    const first = c.close();
    assert.equal(c.close(), first);
    await first;
  }
});
test("source short-C3 terminators and extended rows retain exact native completion bytes", async () => {
  for (let n = 0; n < 8; n++) {
    const terminator = Uint8Array.from({ length: n }, (_, i) => 200 + i),
      row = new Uint8Array([...aojRecord(7), 88, 99]);
    const f = aojPeer({
        respond: (q, push) => {
          if (q.command === 211) {
            push(195, row);
            push(195, terminator);
            return false;
          }
        },
      }),
      c = createViatomAoj20a(f.options);
    try {
      await c.ready;
      const result = await c.readHistory();
      assert.deepEqual(result.end.payload, terminator);
      assert.deepEqual([...result.records[0].extension], [88, 99]);
      assert.equal(result.records[0].numberRaw, 7);
      assert.equal(result.complete, true);
    } finally {
      await c.close();
    }
  }
});
test("maximum selected history burst is bounded and preserves all4096 source rows without index assumptions", async () => {
  const rows = Array.from({ length: 4096 }, (_, i) => aojRecord(i & 255)),
    f = aojPeer({ historyRows: rows }),
    c = createViatomAoj20a(f.options);
  try {
    await c.ready;
    const r = await c.readHistory({ maxRecords: 4096 });
    assert.equal(r.records.length, 4096);
    assert.equal(r.frames.length, 4096);
    assert.equal(r.records[4095].numberRaw, 255);
    assert.deepEqual(
      f.requests.map((q) => q.command),
      [213, 211],
    );
  } finally {
    await c.close();
  }
});
