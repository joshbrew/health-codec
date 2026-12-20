import test from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  EmotiBitError,
  decodeEmotiBitOscDatagram,
  emotiBitOscDefaultPatch,
  emotiBitOscDevice,
  connectEmotiBitOsc,
  connectEmotiBit,
  decodeEmotiBitInfoJson,
  emotiBitChannelInfo,
  emotiBitModeStatus,
  decodeEmotiBitPacket,
  emotiBitSignal,
  emotiBitDevice,
} from "../dist/local/emotibit.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  oscString,
  oscMessage,
  oscBundle,
  infoFixture,
} from "../../health-codec-node/tests/emotibit-osc-fixture.mjs";
const code = (c) => (e) => e instanceof EmotiBitError && e.code === c,
  encode = (s) => new TextEncoder().encode(s),
  info = (rows) =>
    decodeEmotiBitInfoJson(encode(JSON.stringify(rows ?? infoFixture()))),
  source = {
    targetUserId: "u",
    connectionId: "c",
    deviceId: "sensor",
    transport: "osc",
  },
  packet = (text) => decodeEmotiBitPacket(encode(text));
test("independent Python struct vectors retain exact NaN payload bytes,float ordering and unsigned bundle word", () => {
  const f = JSON.parse(
    readFileSync(
      new URL("./fixtures/emotibit-osc-python.json", import.meta.url),
      "utf8",
    ),
  );
  for (const name of ["message", "bundle"]) {
    const bytes = Buffer.from(f[name], "hex"),
      d = decodeEmotiBitOscDatagram(bytes),
      m = d.messages[0];
    assert.deepEqual([...m.finite], [1, 0, 0, 0, 1]);
    assert.equal(m.samples[0], 1.25);
    assert.equal(Object.is(m.samples[4], -0), true);
    assert.equal(Buffer.from(d.raw).toString("hex"), f[name]);
    if (name === "bundle") assert.equal(m.bundleTimeTags[0], BigInt(f.time));
  }
});
test("Buffer subranges are snapshotted for native packets,sidecar JSON and OSC without leaking slab offsets", () => {
  const body = Buffer.from("1,2,1,PI,1,100,4\n"),
    slab = Buffer.concat([Buffer.alloc(11), body, Buffer.alloc(7)]),
    p = decodeEmotiBitPacket(slab.subarray(11, 11 + body.length));
  slab.fill(0);
  assert.deepEqual(p.raw, new Uint8Array(body));
  const json = Buffer.from(JSON.stringify(infoFixture())),
    file = decodeEmotiBitInfoJson(json);
  json.fill(0);
  assert.equal(
    JSON.parse(new TextDecoder().decode(file.raw))[0].info.name,
    "EmotiBitData",
  );
  const m = oscMessage("/a", [5]),
    outer = Buffer.concat([Buffer.alloc(13), m, Buffer.alloc(9)]),
    d = decodeEmotiBitOscDatagram(outer.subarray(13, 13 + m.length));
  outer.fill(0);
  assert.equal(d.messages[0].samples[0], 5);
  assert.deepEqual(d.raw, new Uint8Array(m));
});
function feed(values) {
  let i = 0,
    closed = false,
    reads = 0;
  return {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    get reads() {
      return reads;
    },
    async read() {
      reads++;
      const bytes = values[i++];
      if (!bytes) throw new EmotiBitError("closed");
      return {
        bytes,
        receivedTimeMs: 123,
        peer: { address: "127.0.0.1", port: 4567 },
      };
    },
    async close() {
      closed = true;
      return { forced: false };
    },
  };
}
test("native OSC float arrays preserve order,IEEE32 nonfinite mask,signed zero and owned raw bytes", () => {
  const bytes = oscMessage("/EmotiBit/0/PPG:IR", [
      1.25,
      NaN,
      Infinity,
      -Infinity,
      -0,
    ]),
    expected = Buffer.from(bytes),
    d = decodeEmotiBitOscDatagram(bytes),
    m = d.messages[0];
  bytes.fill(0);
  assert.equal(m.format, "float32");
  assert.ok(m.samples instanceof Float32Array);
  assert.deepEqual([...m.finite], [1, 0, 0, 0, 1]);
  assert.equal(Object.is(m.samples[4], -0), true);
  assert.deepEqual(d.raw, new Uint8Array(expected));
  assert.deepEqual(m.bundleTimeTags, []);
  assert.equal("header" in m, false);
});
test("bare and nested bundle framing retain exact UInt64 time words,wire order and message offsets without scheduling", () => {
  const first = oscMessage("/a", [1]),
    last = oscMessage("/c", [3]),
    bytes = oscBundle(
      [first, oscBundle([oscMessage("/b", [2])], 0xffffffffffffffffn), last],
      0xfedcba9876543210n,
    ),
    d = decodeEmotiBitOscDatagram(bytes);
  assert.deepEqual(
    d.messages.map((m) => m.address),
    ["/a", "/b", "/c"],
  );
  assert.deepEqual(d.messages[1].bundleTimeTags, [
    0xfedcba9876543210n,
    0xffffffffffffffffn,
  ]);
  for (const m of d.messages)
    assert.deepEqual(m.raw, d.raw.subarray(m.offset, m.offset + m.raw.length));
  assert.equal(decodeEmotiBitOscDatagram(oscBundle([])).messages.length, 0);
});
test("unmapped float addresses and non-float argument payloads remain observable raw without sensor coercion", () => {
  const opaque = Buffer.concat([
      oscString("/EmotiBit/0/PPG:IR"),
      oscString(",is"),
      Buffer.from("0000000778000000", "hex"),
    ]),
    d = decodeEmotiBitOscDatagram(
      oscBundle([opaque, oscMessage("/future", [4])]),
    ),
    m = d.messages[0];
  assert.equal(m.format, "uninterpreted");
  assert.equal(m.typeTags, ",is");
  assert.deepEqual(
    m.argumentPayload,
    new Uint8Array(Buffer.from("0000000778000000", "hex")),
  );
  assert.equal(d.messages[1].address, "/future");
});
test("all20 pinned default relay patches have exact source spelling and distinct native tags", () => {
  assert.equal(Object.keys(emotiBitOscDefaultPatch).length, 20);
  assert.equal(new Set(Object.values(emotiBitOscDefaultPatch)).size, 20);
  assert.equal(emotiBitOscDefaultPatch["/EmotiBit/0/SCR:RIS"], "SR");
  assert.equal(emotiBitOscDefaultPatch["/EmotiBit/0/PPG:GRN"], "PG");
  assert.equal(Object.values(emotiBitOscDefaultPatch).includes("T1"), false);
});
test("OSC string terminators,padding,ASCII,address/type headers and float argument lengths reject malformed input", () => {
  const good = oscMessage("/a", [1]);
  for (const bytes of [
    good.subarray(0, -1),
    Buffer.from("2f6100012c6600003f800000", "hex"),
    Buffer.from("2f610000786600003f800000", "hex"),
    Buffer.concat([oscString("a"), oscString(",f"), Buffer.alloc(4)]),
    Buffer.concat([oscString("/a"), oscString(",ff"), Buffer.alloc(4)]),
    Buffer.from("2fff00002c000000", "hex"),
  ])
    assert.throws(() => decodeEmotiBitOscDatagram(bytes), code("format"));
});
test("bundle element signed size,boundary,alignment and trailing garbage reject without stitching datagrams", () => {
  for (const n of [0, -1, 5, 1000]) {
    const b = Buffer.alloc(20);
    b.write("#bundle\0");
    b.writeBigUInt64BE(1n, 8);
    b.writeInt32BE(n, 16);
    assert.throws(() => decodeEmotiBitOscDatagram(b), code("format"));
  }
  const b = oscBundle([oscMessage("/a", [1])]);
  assert.throws(
    () => decodeEmotiBitOscDatagram(Buffer.concat([b, Buffer.alloc(4)])),
    code("format"),
  );
});
test("byte,total element,empty-container depth and per-message sample budgets are independent", () => {
  assert.throws(
    () =>
      decodeEmotiBitOscDatagram(oscMessage("/a", Array(10).fill(1)), {
        maxDatagramBytes: 32,
      }),
    code("capacity"),
  );
  assert.throws(
    () =>
      decodeEmotiBitOscDatagram(oscBundle([oscBundle([]), oscBundle([])]), {
        maxPacketsPerDatagram: 2,
      }),
    code("capacity"),
  );
  assert.throws(
    () =>
      decodeEmotiBitOscDatagram(oscBundle([oscBundle([oscBundle([])])]), {
        maxBundleDepth: 1,
      }),
    code("capacity"),
  );
  assert.throws(
    () =>
      decodeEmotiBitOscDatagram(oscMessage("/a", [1, 2]), {
        maxSamplesPerMessage: 1,
      }),
    code("capacity"),
  );
  assert.throws(
    () => decodeEmotiBitOscDatagram(new Uint8Array(new SharedArrayBuffer(32))),
    code("capacity"),
  );
});
test("OSC selected common getters retain native raw and absent sensor clock,including exact custom patches", async () => {
  const patch = { "/custom/ppg": "PG" },
    p = feed([oscMessage("/unknown", [7]), oscMessage("/custom/ppg", [2, 3])]),
    e = createHealthApi({
      e: emotiBitOscDevice(["ppg"], { source, patch, openDatagrams: () => p }),
    }).device("e");
  patch["/custom/ppg"] = "PR";
  await e.start({});
  assert.equal(p.reads, 0);
  const r = await e.getPpg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.ppg[0].tag, "PG");
  assert.equal(r.data.ppg[0].clock, "native-sensor-clock-not-forwarded");
  assert.equal(r.raw.source.targetUserId, "u");
  assert.equal(r.raw.receivedDatagramIndex, 1);
  assert.equal(r.raw.receivedTimeMs, 123);
  assert.equal(e.api.stats().ignored, 1);
  await e.disconnect();
  assert.equal(e.api.lastCloseResult.nativeAcquisitionStopped, false);
});
test("zero-argument or opaque mapped OSC messages skip common projection and remain in native batches", async () => {
  const empty = oscMessage("/EmotiBit/0/PPG:IR", []),
    opaque = Buffer.concat([
      oscString("/EmotiBit/0/PPG:IR"),
      oscString(",i"),
      Buffer.alloc(4),
    ]),
    p = feed([
      oscBundle([empty, opaque, oscMessage("/EmotiBit/0/PPG:IR", [8])]),
    ]),
    e = createHealthApi({
      e: emotiBitOscDevice(["ppg"], { source, openDatagrams: () => p }),
    }).device("e");
  await e.start({});
  const r = await e.getPpg();
  assert.equal(r.data.ppg.length, 1);
  assert.equal(r.raw.messages.length, 3);
  await e.disconnect();
});
test("CSV and OSC share one physical datagram lease;second route cannot steal or close the owner", async () => {
  const p = feed([oscMessage("/a", [1])]),
    c = await connectEmotiBitOsc({ source, openDatagrams: () => p });
  await assert.rejects(
    connectEmotiBit({ source, openDatagrams: () => p }),
    code("ownership"),
  );
  assert.equal(p.closed, false);
  await c.close();
  assert.equal(p.closed, true);
});
test("OSC malformed read faults close the owned feed;host selectors and unsupported metrics fail before opening", async () => {
  let opens = 0;
  const p = feed([encode("not osc")]),
    c = await connectEmotiBitOsc({
      source,
      openDatagrams: () => {
        opens++;
        return p;
      },
    });
  await assert.rejects(c.read(), code("format"));
  assert.equal(p.closed, true);
  await assert.rejects(
    connectEmotiBitOsc({
      source,
      maxBundleDepth: 0,
      openDatagrams: () => {
        opens++;
        return p;
      },
    }),
    code("input"),
  );
  assert.equal(opens, 1);
  for (const metrics of [["events"], ["ppg", "ppg"], []])
    assert.throws(
      () => emotiBitOscDevice(metrics, { source, openDatagrams: () => p }),
      code("input"),
    );
  assert.throws(
    () =>
      emotiBitOscDevice(["ppg"], {
        source,
        patch: { "/a*": "PG" },
        openDatagrams: () => p,
      }),
    code("input"),
  );
});
test("whole operation deadline and abort close blocked OSC readers with no idle polling", async () => {
  let closed = false,
    reads = 0;
  const a = new AbortController(),
    p = {
      ready: Promise.resolve(),
      get closed() {
        return closed;
      },
      read() {
        reads++;
        return new Promise(() => {});
      },
      async close() {
        closed = true;
        return { forced: false };
      },
    },
    c = await connectEmotiBitOsc({
      source,
      signal: a.signal,
      openDatagrams: () => p,
      closeTimeoutMs: 5,
    });
  assert.equal(reads, 0);
  const r = c.read();
  await new Promise((r) => setTimeout(r, 0));
  a.abort();
  await assert.rejects(r, code("aborted"));
  assert.equal(closed, true);
  assert.equal((await c.close()).forced, true);
});
test("complete synthetic firmware sidecar retains14 channel groups,rates,units,setup,identity and exact JSON bytes", () => {
  const rows = infoFixture(),
    raw = encode(JSON.stringify(rows)),
    d = decodeEmotiBitInfoJson(raw);
  raw.fill(0);
  assert.equal(d.streams.length, 14);
  assert.equal(d.device.firmware_version, "1.14.3");
  assert.equal(emotiBitChannelInfo(d, "PI").nominal_srate, 25);
  assert.equal(emotiBitChannelInfo(d, "T0").units, "degrees celcius");
  assert.equal(emotiBitChannelInfo(d, "BI").units, "mS");
  assert.equal(emotiBitChannelInfo(d, "HR").nominal_srate, undefined);
  assert.equal(emotiBitChannelInfo(d, "EA").setup.enable_digital_filter, true);
  assert.equal(emotiBitChannelInfo(d, "missing"), undefined);
  assert.equal(JSON.parse(new TextDecoder().decode(d.raw)).length, 15);
});
test("sidecar nullable calibration and zero/absent rates remain declarations without defaults or conversions", () => {
  const rows = infoFixture();
  rows[4].info.setup = {
    eda_transform_slope: null,
    eda_transform_intercept: -1,
    enable_digital_filter: false,
  };
  rows[4].info.nominal_srate = 0;
  const d = info(rows);
  assert.equal(emotiBitChannelInfo(d, "EA").setup.eda_transform_slope, null);
  assert.equal(emotiBitChannelInfo(d, "EA").nominal_srate, 0);
  const p = packet("1,2,1,EA,1,100,3\n"),
    s = emotiBitSignal(p, d);
  assert.equal(s.unit, "native-unspecified");
  assert.equal(s.samples[0], 3);
  assert.equal(s.metadata.units, "microsiemens");
});
test("sidecar unknown fields and prototype-like JSON keys are frozen native values without prototype mutation", () => {
  const rows = infoFixture();
  rows[1].info.future = { key: [1, true, null] };
  const text = JSON.stringify(rows).replace(
      '"future":{',
      '"__proto__":{"safe":true},"future":{',
    ),
    d = decodeEmotiBitInfoJson(encode(text));
  assert.equal(Object.getPrototypeOf(d.streams[0]), null);
  assert.equal(d.streams[0].__proto__.safe, true);
  assert.equal(Object.isFrozen(d.streams[0].future), true);
  assert.equal({}.safe, undefined);
});
test("sidecar byte/depth/value/record bounds,duplicate keys,unsafe numbers and invalid known metadata reject", () => {
  assert.throws(
    () => decodeEmotiBitInfoJson(new Uint8Array(262145)),
    code("capacity"),
  );
  assert.throws(
    () => decodeEmotiBitInfoJson(encode("[".repeat(18) + "0" + "]".repeat(18))),
    code("capacity"),
  );
  for (const text of [
    '[{"info":{"name":"EmotiBitData","name":"other","type":"Multimodal"}}]',
    "[1e999]",
    "[9007199254740993]",
    "[]",
    '[{"info":{"name":"other","type":"Multimodal"}}]',
  ])
    assert.throws(() => decodeEmotiBitInfoJson(encode(text)), code("format"));
  const rows = infoFixture();
  rows[1].info.channel_count = 2;
  assert.throws(() => info(rows), code("format"));
});
test("sidecar repeated tags,wrong rates/setup types and serial identifiers cannot silently bind ambiguous metadata", () => {
  for (const change of [
    (r) => (r[2].info.typeTags = ["AX", "AY", "AZ"]),
    (r) => (r[1].info.nominal_srate = -1),
    (r) => (r[1].info.setup.range = "4"),
    (r) => (r[9].info.sensor_serial_number_a = 4294967296),
    (r) => r.push(r[0]),
  ]) {
    const rows = infoFixture();
    change(rows);
    assert.throws(() => info(rows), code("format"));
  }
});
test("explicit sidecar bindings are snapshotted and shared by CSV/OSC projections without changing native unit/value", async () => {
  for (const osc of [true, false]) {
    const file = info(),
      p = feed([
        osc
          ? oscMessage("/EmotiBit/0/PPG:IR", [4])
          : encode("1,2,1,PI,1,100,4\n"),
      ]),
      e = createHealthApi({
        e: (osc ? emotiBitOscDevice : emotiBitDevice)(["ppg"], {
          source,
          info: file,
          openDatagrams: () => p,
        }),
      }).device("e");
    await e.start({});
    file.raw.fill(0);
    const r = await e.getPpg();
    assert.equal(r.data.ppg[0].metadata.units, "raw units");
    assert.equal(r.data.ppg[0].metadata.nominal_srate, 25);
    assert.equal(r.data.ppg[0].samples[0], 4);
    assert.equal(r.data.ppg[0].unit, "native-unspecified");
    assert.equal(r.raw.info.device.device_id, "fixture-device");
    await e.disconnect();
  }
});
test("EM observed status preserves native4-count anomaly with optional recording filename and power", () => {
  for (const [payload, expected] of [
    ["RS,RB,trial.csv,PS,MN", { state: "RB", filename: "trial.csv" }],
    ["RS,RE,PS,ML", { state: "RE" }],
  ]) {
    const p = packet("1,2,4,EM,1,100," + payload + "\n"),
      s = emotiBitModeStatus(p);
    assert.deepEqual(s.recording, expected);
    assert.equal(s.raw, p);
  }
  for (const payload of [
    "RS,RB,PS,MN",
    "RS,RE,PS,XX",
    "PS,MN,RS,RE",
    "RS,RB,,PS,MN",
  ])
    assert.throws(
      () => emotiBitModeStatus(packet("1,2,4,EM,1,100," + payload + "\n")),
      code("format"),
    );
});
