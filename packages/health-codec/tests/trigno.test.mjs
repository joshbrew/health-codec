import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  TrignoDataDecoder,
  TrignoReplyDecoder,
  TrignoError,
  createTrignoConnection,
  trignoDevice,
  trignoQueryCommand,
  trignoSensorCommand,
  trignoChannelCommand,
  trignoPorts,
} from "../dist/local/trigno.js";
import { createHealthApi } from "../dist/api/index.js";
test("one Trigno owner serves concurrent EMG and auxiliary getters with one START and independent native clocks", async () => {
  const f = fixture(),
    aux = bytePort();
  f.onStart(() => {
    f.data.send(new Uint8Array(128));
    aux.send(new Uint8Array(576));
  });
  const mapping = { emg: "primary", accelerometer: "aux" },
    head = createHealthApi({
      head: trignoDevice(mapping, () =>
        createTrignoConnection({
          ...f.options,
          ports: ["primary", "aux"],
          connectData: (port) => (port === "primary" ? f.data : aux),
        }),
      ),
    }).device("head");
  try {
    assert.equal((await head.setup({})).status, "ready");
    const r = await head.getData({ emg: undefined, accelerometer: undefined });
    assert.equal(r.status, "complete");
    assert.equal(r.data.emg.port, "primary");
    assert.equal(r.data.accelerometer.port, "aux");
    assert.deepEqual(r.data.emg.samples.shape, [2, 16]);
    assert.deepEqual(r.data.accelerometer.samples.shape, [1, 144]);
    assert.notEqual(r.data.emg.clockId, r.data.accelerometer.clockId);
    assert.equal(r.data.accelerometer.sampleRateHz, 2 / 0.0135);
    assert.equal(f.commands.filter((c) => c === "START").length, 1);
  } finally {
    await head.disconnect();
  }
  assert.equal(f.commands.filter((c) => c === "STOP").length, 1);
  assert.equal(aux.closed, true);
});
test("metric/port mapping rejects duplicate physical readers and setup validates that every mapped socket is owned", async () => {
  assert.throws(
    () => trignoDevice({ emg: "primary", ecg: "primary" }, () => {}),
    { code: "input" },
  );
  const f = fixture(),
    head = createHealthApi({
      head: trignoDevice({ emg: "primary", accelerometer: "aux" }, () =>
        createTrignoConnection(f.options),
      ),
    }).device("head");
  assert.notEqual((await head.setup({})).status, "ready");
  assert.equal(f.data.closed, true);
  assert.equal(f.control.closed, true);
});
import { fixture, source, bytePort } from "./fixtures/trigno-helper.mjs";
const vectors = JSON.parse(
    fs.readFileSync(new URL("./fixtures/trigno-vectors.json", import.meta.url)),
  ),
  expected = (v) =>
    v === "nan"
      ? NaN
      : v === "inf"
        ? Infinity
        : v === "-inf"
          ? -Infinity
          : v === "-0"
            ? -0
            : v;
const pause = () => new Promise((resolve) => setTimeout(resolve, 0));
test("observed native byte-order/rate configuration drift cannot silently relabel an existing decoder", async () => {
  const overrides = { "ENDIANNESS?": "LITTLE" },
    f = fixture(overrides),
    c = createTrignoConnection(f.options);
  await c.ready;
  overrides["ENDIANNESS?"] = "BIG";
  await assert.rejects(c.query("endianness"), { code: "protocol" });
  assert.equal(c.closed, true);
  assert.equal(f.data.closed, true);
});
test("command replies frame across every TCP split,coalesced packets and multiline bodies", () => {
  const text = "Delsys test\r\n\r\nSTART OFF\r\nSTOP OFF\r\n\r\n",
    bytes = new TextEncoder().encode(text);
  for (let split = 0; split <= bytes.length; split++) {
    const d = new TrignoReplyDecoder(),
      out = [...d.push(bytes.slice(0, split)), ...d.push(bytes.slice(split))];
    assert.deepEqual(out, ["Delsys test", "START OFF\r\nSTOP OFF"]);
    d.finish();
  }
});
test("native text rejects non-ASCII,unterminated frames,oversized headers and empty packets", () => {
  for (const bytes of [
    new Uint8Array([0]),
    new Uint8Array([255]),
    new TextEncoder().encode("\r\n\r\n"),
  ])
    assert.throws(() => new TrignoReplyDecoder().push(bytes), TrignoError);
  const d = new TrignoReplyDecoder(16);
  assert.throws(() => d.push(new Uint8Array(17)), { code: "bounds" });
  const t = new TrignoReplyDecoder();
  t.push(new TextEncoder().encode("partial"));
  assert.throws(() => t.finish(), { code: "protocol" });
});
test("all modern/legacy layouts and both endians match eight independent Python vectors at every byte boundary", () => {
  for (const v of vectors) {
    const raw = new Uint8Array(Buffer.from(v.hex, "hex"));
    for (let split = 0; split <= raw.length; split++) {
      const decoder = new TrignoDataDecoder(
          v.port,
          v.endian === "little",
          2000,
          1,
        ),
        blocks = [
          ...decoder.push(raw.slice(0, split)),
          ...decoder.push(raw.slice(split)),
        ];
      assert.equal(blocks.length, 2);
      assert.deepEqual(
        blocks.flatMap((b) => [...b.samples.values]),
        v.values.map(expected),
      );
      assert.equal(blocks[1].firstSampleIndex, 1);
      assert.deepEqual(
        new Uint8Array(Buffer.concat(blocks.map((b) => Buffer.from(b.raw)))),
        raw,
      );
      assert.equal(blocks[0].acquisitionTimestamps, null);
      decoder.finish();
    }
  }
});
test("partial rows retain exact wire bytes without fabricated samples;invalid decoding limits fail early", () => {
  const d = new TrignoDataDecoder("aux", true, 148.148);
  assert.equal(d.push(new Uint8Array([1, 2, 3])).length, 0);
  assert.deepEqual([...d.pendingRaw], [1, 2, 3]);
  assert.throws(() => d.finish(), { code: "protocol" });
  assert.throws(() => new TrignoDataDecoder("other", true, 1), {
    code: "input",
  });
  assert.throws(() => new TrignoDataDecoder("primary", true, 0), {
    code: "input",
  });
});
test("native query tree is canonical,bounded and cannot inject control commands", () => {
  assert.equal(trignoQueryCommand("maxSamplesEmg"), "MAX SAMPLES EMG?");
  assert.equal(trignoSensorCommand(16, "startIndex"), "SENSOR 16 STARTINDEX?");
  assert.equal(trignoChannelCommand(1, 2, "rate"), "SENSOR 1 CHANNEL 2 RATE?");
  for (const fn of [
    () => trignoQueryCommand("START"),
    () => trignoSensorCommand(0, "mode"),
    () => trignoChannelCommand(1, 17, "rate"),
    () => trignoSensorCommand(1, "MODE?\r\nSTART"),
  ])
    assert.throws(fn, { code: "input" });
});
test("invalid ownership,source,slot and legacy rate cannot connect a base", () => {
  const f = fixture();
  for (const options of [
    { ownership: "shared" },
    { slots: [1, 1] },
    { slots: [17] },
    { ports: ["legacyPrimary"] },
    { source: { ...source, targetUserId: "" } },
  ])
    assert.throws(() => createTrignoConnection({ ...f.options, ...options }));
  assert.equal(f.commands.length, 0);
});
test("ready queries native rate,byte order,allocation and per-channel logs without starting or reading data", async () => {
  const f = fixture(),
    c = createTrignoConnection(f.options);
  const d = await c.ready;
  assert.equal(d.ports[0].sampleRateHz, 2000);
  assert.equal(d.sensors[0].channels[0].nativeRateHz, 1481.48148148);
  assert.equal(d.sensors[0].channels[0].unit, "Volts");
  assert.equal(d.sensors[0].startIndex, 0);
  assert.equal(f.data.reads, 0);
  assert.equal(f.commands.includes("START"), false);
  const r = await c.close();
  assert.equal(r.stop, "not-started");
  assert.equal(f.commands.includes("STOP"), false);
});
test("MASTER rejection closes before data connection and never takes ownership or stops another session", async () => {
  const f = fixture({ "MASTER?": "NO" });
  let dataOpened = 0;
  const c = createTrignoConnection({
    ...f.options,
    connectData: () => {
      dataOpened++;
      return f.data;
    },
  });
  await assert.rejects(c.ready, { code: "ownership" });
  assert.equal(dataOpened, 0);
  assert.deepEqual(f.commands, ["MASTER?"]);
  assert.equal(f.control.closed, true);
});
test("invalid native schema and rejected commands fail before START and release ports", async () => {
  for (const overrides of [
    { "ENDIANNESS?": "UNKNOWN" },
    { "FRAME INTERVAL?": "0" },
    { "SENSOR 1 STARTINDEX?": "16" },
    { "VERSION?": "INVALID COMMAND" },
  ]) {
    const f = fixture(overrides),
      c = createTrignoConnection(f.options);
    await assert.rejects(c.ready);
    assert.equal(f.commands.includes("START"), false);
    assert.equal(f.control.closed, true);
  }
});
test("inactive/unpaired slots retain native identity without manufacturing an active channel mapping", async () => {
  for (const overrides of [
    { "SENSOR 1 PAIRED?": "NO" },
    {
      "SENSOR 1 ACTIVE?": "NO",
      "SENSOR 1 STARTINDEX?": "-1",
      "SENSOR 1 CHANNELCOUNT?": "0",
    },
  ]) {
    const f = fixture(overrides),
      c = createTrignoConnection(f.options),
      d = await c.ready;
    assert.equal(d.sensors[0].channels, undefined);
    assert.equal(d.sensors[0].startIndex, undefined);
    await c.close();
  }
});
test("read starts once,returns exact row-major floats/raw/source and STOP is acknowledged on owned close", async () => {
  const f = fixture(),
    v = vectors[0],
    raw = new Uint8Array(Buffer.from(v.hex, "hex"));
  f.onStart(() => {
    f.data.send(raw.slice(0, 17));
    f.data.send(raw.slice(17));
  });
  const c = createTrignoConnection(f.options);
  await c.ready;
  const a = await c.read("primary");
  assert.deepEqual([...a.samples.values], v.values.map(expected));
  assert.equal(a.source.targetUserId, source.targetUserId);
  assert.equal(a.nativeLoss, null);
  assert.equal(a.portDescriptor.channelCount, trignoPorts.primary.channels);
  assert.equal(f.commands.filter((x) => x === "START").length, 1);
  const report = await c.close();
  assert.equal(report.stop, "acknowledged");
  assert.equal(f.commands.filter((x) => x === "STOP").length, 1);
  assert.equal(f.data.closed, true);
  assert.deepEqual([...(await c.close()).trailingBytes.primary], []);
});
test("explicit stop does not restart an old buffered acquisition", async () => {
  const f = fixture(),
    c = createTrignoConnection(f.options);
  await c.ready;
  f.onStart(() => f.data.send(new Uint8Array(128)));
  await c.read("primary");
  await c.stop();
  await assert.rejects(c.read("primary"), { code: "stopped" });
  assert.equal(f.commands.filter((x) => x === "START").length, 1);
  assert.equal(f.commands.filter((x) => x === "STOP").length, 1);
});
test("bounded native block backlog fails visibly and closes the owned acquisition", async () => {
  const f = fixture();
  f.onStart(() => f.data.send(new Uint8Array(192)));
  const c = createTrignoConnection({
    ...f.options,
    maxRows: 1,
    maxPendingBlocks: 2,
  });
  await assert.rejects(c.read("primary"), { code: "bounds" });
  assert.equal(c.closed, true);
  assert.equal(f.commands.includes("STOP"), true);
});
test("deadline handles a noncooperative byte reader and retains exact incomplete final row diagnostics", async () => {
  const f = fixture(),
    c = createTrignoConnection({ ...f.options, timeoutMs: 15 });
  await c.ready;
  f.onStart(() => f.data.send(new Uint8Array([1, 2, 3])));
  const read = f.data.read.bind(f.data);
  let n = 0;
  f.data.read = (opts) => (++n === 1 ? read(opts) : new Promise(() => {}));
  await assert.rejects(c.read("primary"), { code: "deadline" });
  assert.deepEqual([...(await c.close()).trailingBytes.primary], [1, 2, 3]);
  assert.equal(f.control.closed, true);
});
test("uncertain START acknowledgment still attempts STOP and retains the actual acknowledgment", async () => {
  const f = fixture({ START: null }),
    c = createTrignoConnection({ ...f.options, timeoutMs: 10 });
  await c.ready;
  await assert.rejects(c.read("primary"), { code: "deadline" });
  const r = await c.close();
  assert.equal(r.stop, "acknowledged");
  assert.equal(f.commands.includes("STOP"), true);
});
test("closing initialization disposes already-open and late-arriving ports without waiting for native ready", async () => {
  const f = fixture();
  let release;
  f.control.ready = new Promise((resolve) => (release = resolve));
  const c = createTrignoConnection(f.options);
  await pause();
  await c.close();
  assert.equal(f.control.closed, true);
  release();
  await assert.rejects(c.ready, { code: "closed" });
  const late = bytePort();
  let resolve;
  const d = createTrignoConnection({
    ...f.options,
    connectControl: () => new Promise((r) => (resolve = r)),
  });
  await d.close();
  resolve(late);
  await assert.rejects(d.ready, { code: "closed" });
  assert.equal(late.closed, true);
});
test("common metric is explicit,factory is inert,native tools stay typed and normal iterator return leaves ownership alive", async () => {
  const f = fixture();
  let connects = 0;
  f.onStart(() => f.data.send(new Uint8Array(128)));
  const definition = trignoDevice({ emg: "primary" }, () => {
      connects++;
      return createTrignoConnection(f.options);
    }),
    head = createHealthApi({ head: definition }).device("head");
  assert.equal(connects, 0);
  await head.setup({});
  const stream = head.stream("emg"),
    item = await stream.next();
  assert.equal(item.value.status, "ok");
  assert.strictEqual(item.value.data.emg, item.value.raw);
  await stream.return();
  assert.equal(head.api.connection().closed, false);
  assert.equal(f.commands.includes("STOP"), false);
  await head.disconnect();
  assert.equal(head.api.lastCloseResult.stop, "acknowledged");
});
test("read/control reservations reject overlaps while independent native control remains available during data wait", async () => {
  const f = fixture(),
    c = createTrignoConnection(f.options);
  await c.ready;
  await c.start();
  const first = c.read("primary");
  await assert.rejects(c.read("primary"), { code: "busy" });
  const query = c.query("version");
  await assert.rejects(c.query("baseSerial"), { code: "busy" });
  assert.equal((await query).text, "3.6.0 synthetic");
  f.data.send(new Uint8Array(64));
  await first;
  await c.close();
});
test("lost START transport keeps hardware-stop uncertainty separate from local cleanup", async () => {
  const f = fixture({ START: null });
  f.onStart(() => f.control.close());
  const c = createTrignoConnection(f.options);
  await c.ready;
  await assert.rejects(c.read("primary"), { code: "transport" });
  const r = await c.close();
  assert.equal(r.stop, "failed");
  assert.equal(f.data.closed, true);
});
test("aggregate native metadata is bounded before acquisition and typed query values retain original reply text", async () => {
  const f = fixture(),
    c = createTrignoConnection({ ...f.options, maxMetadataBytes: 32 });
  await assert.rejects(c.ready, { code: "bounds" });
  assert.equal(f.commands.includes("START"), false);
  assert.equal(f.control.closed, true);
  const g = fixture(),
    d = createTrignoConnection(g.options);
  await d.ready;
  const rate = await d.query("frameInterval");
  assert.equal(rate.value, 0.0135);
  assert.equal(rate.text, "0.0135");
  assert.equal((await d.querySensor(1, "paired")).value, true);
  assert.equal((await d.queryChannel(1, 1, "gain")).value, 300);
  await d.close();
});
test("each acquisition has a distinct received-sample clock even when the host reuses source routing identifiers", async () => {
  const make = () => {
      const f = fixture();
      f.onStart(() => f.data.send(new Uint8Array(64)));
      return createTrignoConnection(f.options);
    },
    a = make(),
    b = make();
  try {
    const x = await a.read("primary"),
      y = await b.read("primary");
    assert.notEqual(x.clockId, y.clockId);
    assert.equal(x.firstSampleIndex, 0);
    assert.equal(y.firstSampleIndex, 0);
  } finally {
    await Promise.all([a.close(), b.close()]);
  }
});
