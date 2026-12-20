import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as api from "../dist/local/esphome/native.js";
import { nativeSample, nativeEqual } from "./esphome-native-fixture.mjs";
const {
    esphomeNativeSchemas: schemas,
    esphomeNativeEnums: enums,
    encodeEsphomeProtobuf: enc,
    decodeEsphomeProtobuf: dec,
    EsphomeNativeError: E,
    createEsphomeNativeFrameDecoder: decoder,
    encodeEsphomePlaintextPacket: plain,
    encodeEsphomeNoiseFrame: noise,
    encodeEsphomeNoiseData: noiseData,
    decodeEsphomeNoiseData: readNoise,
  } = api,
  code = (c) => (e) => e instanceof E && e.code === c;
const oracle = JSON.parse(
  await readFile(
    new URL("./esphome-native-oracle.json", import.meta.url),
    "utf8",
  ),
);
for (const [name, s] of Object.entries(schemas))
  test(
    "native wire " + name + " independent Google protobuf compatibility",
    () => {
      const sample = nativeSample(name, schemas, enums),
        bytes = enc(name, sample);
      assert.ok(nativeEqual(dec(name, bytes).data, sample));
      assert.ok(
        nativeEqual(
          dec(
            name,
            Buffer.from(
              oracle.samples.find((s) => s.name === name).wire,
              "base64",
            ),
          ).data,
          sample,
        ),
      );
      if (s.id !== undefined) {
        assert.equal(api.esphomeNativeMessageId(name), s.id);
        assert.equal(api.esphomeNativeMessageName(s.id), name);
      }
    },
  );
test("wire metadata is frozen and includes every declared message/field/enum", () => {
  assert.equal(Object.keys(schemas).length, 184);
  assert.equal(
    Object.values(schemas).filter((s) => s.id !== undefined).length,
    160,
  );
  assert.equal(Object.keys(enums).length, 50);
  assert.equal(
    Object.values(schemas).reduce(
      (n, s) => n + Object.keys(s.fields).length,
      0,
    ),
    882,
  );
  assert.throws(
    () => (schemas.SensorStateResponse.fields.state.type = "string"),
    TypeError,
  );
  assert.throws(() => (enums.LogLevel.LOG_LEVEL_NONE = 99), TypeError);
});
test("omission,explicit zero,false,empty bytes/strings and IEEE754 NaN/-0 remain distinguishable", () => {
  assert.deepEqual(dec("SensorStateResponse", new Uint8Array()).data, {});
  const r = dec(
    "SensorStateResponse",
    enc("SensorStateResponse", {
      key: 0,
      state: -0,
      missing_state: false,
      device_id: 0,
    }),
  );
  assert.equal(Object.is(r.data.state, -0), true);
  assert.equal(r.data.missing_state, false);
  assert.equal(r.raw.fields.length, 4);
  assert.ok(
    Number.isNaN(
      dec("SensorStateResponse", enc("SensorStateResponse", { state: NaN }))
        .data.state,
    ),
  );
  assert.equal(
    dec(
      "TextSensorStateResponse",
      enc("TextSensorStateResponse", { state: "" }),
    ).data.state,
    "",
  );
  assert.equal(
    dec(
      "SubscribeLogsResponse",
      enc("SubscribeLogsResponse", { message: new Uint8Array() }),
    ).data.message.length,
    0,
  );
});
test("fixed32 is little-endian unsigned and uint64 stays bigint without rounding", () => {
  assert.deepEqual(
    [...enc("SensorStateResponse", { key: 0x89abcdef })],
    [13, 239, 205, 171, 137],
  );
  const name = "BluetoothDeviceRequest",
    r = dec(name, enc(name, { address: 18446744073709551615n }));
  assert.equal(r.data.address, 18446744073709551615n);
  assert.throws(
    () => enc(name, { address: Number.MAX_SAFE_INTEGER }),
    code("input"),
  );
});
test("unknown/duplicate/wrong-wire fields and noncanonical varints preserve original TLVs", () => {
  const bytes = Uint8Array.of(
    21,
    0,
    0,
    128,
    63,
    21,
    0,
    0,
    0,
    64,
    0xf8,
    7,
    5,
    0x10,
    0x81,
    0,
  );
  const r = dec("SensorStateResponse", bytes);
  assert.equal(r.data.state, 2);
  assert.equal(r.raw.fields.length, 4);
  assert.deepEqual(
    r.raw.fields.map((f) => f.known),
    [true, true, false, false],
  );
  assert.deepEqual(r.raw.bytes, bytes);
  assert.deepEqual(r.raw.fields[3].bytes, bytes.subarray(13));
  bytes.fill(0);
  assert.equal(r.raw.bytes[0], 21);
});
test("packed/unpacked repetitions concatenate and duplicate embedded messages merge per protobuf rules", () => {
  const r = dec(
    "ListEntitiesSelectResponse",
    Uint8Array.of(50, 1, 97, 50, 1, 98),
  );
  assert.deepEqual(r.data.options, ["a", "b"]);
  const child1 = enc("DeviceInfoResponse", { area: { area_id: 1 } }),
    child2 = enc("DeviceInfoResponse", { area: { name: "room" } });
  const merged = dec("DeviceInfoResponse", Uint8Array.of(...child1, ...child2));
  assert.deepEqual(merged.data.area, { area_id: 1, name: "room" });
});
test("bounded unknown groups skip matching nested fields and reject mismatched/unterminated groups", () => {
  const r = dec("PingResponse", Uint8Array.of(0x53, 8, 1, 0x54));
  assert.equal(r.raw.fields[0].known, false);
  assert.throws(
    () => dec("PingResponse", Uint8Array.of(0x53, 0x5c)),
    code("protocol"),
  );
  assert.throws(
    () => dec("PingResponse", Uint8Array.of(0x53, 8, 1)),
    code("protocol"),
  );
});
test("bad tags,lengths,varints,wire types and invalid UTF8 reject without payload text", () => {
  for (const bytes of [
    [0],
    [15],
    [10, 5, 1],
    [8, ...Array(11).fill(128)],
    [10, 1, 255],
  ])
    assert.throws(
      () => dec("HelloRequest", Uint8Array.from(bytes)),
      (e) =>
        e instanceof E && e.code === "protocol" && !e.message.includes("255"),
    );
});
test("input validation blocks accessors,unknown keys,unsafe ranges,arrays with holes and malformed UTF16", () => {
  let invoked = false;
  const value = {
    get state() {
      invoked = true;
      return 1;
    },
  };
  for (const data of [
    value,
    { private: "not a schema field" },
    { key: -1 },
    { state: "1" },
  ])
    assert.throws(() => enc("SensorStateResponse", data), code("input"));
  assert.equal(invoked, false);
  assert.throws(
    () => enc("HelloRequest", { client_info: "\ud800" }),
    code("input"),
  );
  assert.throws(
    () => enc("ListEntitiesSelectResponse", { options: Array(1) }),
    code("input"),
  );
  assert.throws(() => dec("constructor", new Uint8Array()), code("input"));
});
test("byte,field and nesting budgets apply to decoding and encoding", () => {
  assert.throws(
    () => enc("HelloRequest", { client_info: "long" }, { maxBytes: 2 }),
    code("capacity"),
  );
  assert.throws(
    () => dec("HelloRequest", Uint8Array.of(16, 1, 24, 2), { maxFields: 1 }),
    code("capacity"),
  );
  assert.throws(
    () =>
      enc(
        "HelloRequest",
        { api_version_major: 1, api_version_minor: 2 },
        { maxFields: 1 },
      ),
    code("capacity"),
  );
  assert.throws(
    () =>
      dec("PingResponse", Uint8Array.of(0x53, 0x53, 0x53, 0x54, 0x54, 0x54), {
        maxDepth: 1,
      }),
    code("capacity"),
  );
});
test("plaintext frames parse at every byte split without losing boundaries or native IDs", () => {
  const expected = api.encodeEsphomeNativeMessage(
    "SensorStateResponse",
    { key: 0x89abcdef, state: 1.25 },
    "plaintext",
  );
  for (let i = 0; i <= expected.length; i++) {
    const d = decoder({ format: "plaintext" }),
      frames = [
        ...d.push(expected.subarray(0, i)),
        ...d.push(expected.subarray(i)),
      ];
    d.finish();
    assert.equal(frames.length, 1);
    assert.deepEqual(frames[0].bytes, expected);
    const event = api.decodeEsphomeNativePacket(frames[0]);
    assert.equal(event.name, "SensorStateResponse");
    assert.equal(event.message.data.state, 1.25);
  }
});
test("large/high-ID/zero-length plaintext and opaque future message IDs stay native", () => {
  const payload = new Uint8Array(65535),
    bytes = plain(65535, payload),
    d = decoder({ format: "plaintext" }),
    [p] = d.push(bytes);
  assert.equal(p.type, 65535);
  assert.equal(p.payload.length, 65535);
  assert.equal(api.decodeEsphomeNativePacket(p).kind, "unknown");
  assert.equal([...d.push(plain(0, new Uint8Array()))][0].payload.length, 0);
  d.finish();
});
test("Noise framing preserves opaque hello/handshake/ciphertext;authenticated data remains a separate explicit boundary", () => {
  const opaque = Uint8Array.of(0, 255, 1),
    bytes = noise(opaque);
  for (let i = 0; i <= bytes.length; i++) {
    const d = decoder({ format: "noise" }),
      f = [...d.push(bytes.subarray(0, i)), ...d.push(bytes.subarray(i))];
    d.finish();
    assert.deepEqual(f[0].payload, opaque);
    assert.deepEqual(f[0].bytes, bytes);
  }
  assert.equal(
    [...decoder({ format: "noise" }).push(Uint8Array.of(1, 0, 0))][0].payload
      .length,
    0,
  );
  const native = noiseData(25, enc("SensorStateResponse", { state: 1.25 })),
    p = readNoise(Uint8Array.of(...native, 0, 0));
  assert.equal(p.type, 25);
  assert.equal(p.trailing.length, 2);
  assert.equal(api.decodeEsphomeNativePacket(p).message.data.state, 1.25);
  assert.throws(() => readNoise(Uint8Array.of(0, 25, 0, 5)), code("protocol"));
});
test("frame bounds,invalid indicator/varint,EOF and close fence further input", () => {
  for (const format of ["plaintext", "noise"]) {
    const d = decoder({ format });
    assert.throws(
      () => [...d.push(Uint8Array.of(format === "noise" ? 0 : 1))],
      code("protocol"),
    );
    assert.equal(d.stats().failed, true);
    assert.throws(() => [...d.push(new Uint8Array())], code("closed"));
  }
  const d = decoder({ format: "plaintext" });
  [...d.push(Uint8Array.of(0, 3, 25, 1))];
  assert.throws(() => d.finish(), code("protocol"));
  assert.throws(
    () => [
      ...decoder({ format: "plaintext", maxPayloadBytes: 2 }).push(
        plain(25, Uint8Array.of(1, 2, 3)),
      ),
    ],
    code("capacity"),
  );
  assert.throws(
    () => [
      ...decoder({ format: "plaintext" }).push(Uint8Array.of(0, 128, 128, 128)),
    ],
    code("protocol"),
  );
  assert.throws(() => noiseData(25, new Uint8Array(65516)), code("capacity"));
});
test("intentional close discards partial frame and reentrant generator input stays fenced", () => {
  const d = decoder({ format: "plaintext" }),
    bytes = Uint8Array.of(
      ...plain(7, new Uint8Array()),
      ...plain(8, new Uint8Array()),
    ),
    it = d.push(bytes);
  it.next();
  d.close();
  assert.equal(it.next().done, true);
  assert.equal(d.stats().pendingBytes, 0);
  assert.throws(() => [...d.push(bytes)], code("closed"));
});
test("owned frame bytes survive tiny reused source chunks", () => {
  const bytes = plain(25, enc("SensorStateResponse", { state: 1.25 })),
    d = decoder({ format: "plaintext" }),
    shared = new Uint8Array(1),
    out = [];
  for (const b of bytes) {
    shared[0] = b;
    out.push(...d.push(shared));
  }
  shared[0] = 255;
  assert.deepEqual(out[0].bytes, bytes);
});
