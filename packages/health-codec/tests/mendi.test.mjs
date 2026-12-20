import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeMendiMessage,
  mendiProtocol,
  MendiError,
} from "../dist/local/mendi.js";
const vi = (n) => {
  n = BigInt.asUintN(64, BigInt(n));
  const a = [];
  do {
    let b = Number(n & 127n);
    n >>= 7n;
    a.push(b | (n ? 128 : 0));
  } while (n);
  return a;
};
const scalar = (field, n) => [...vi(field * 8), ...vi(n)];
const fixed = (field, n) => {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n, true);
  return [...vi(field * 8 + 5), ...b];
};
const float = (field, n) => {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setFloat32(0, n, true);
  return [...vi(field * 8 + 5), ...b];
};
const blob = (field, b) => [...vi(field * 8 + 2), ...vi(b.length), ...b];
const decode = (k, a, o) => decodeMendiMessage(k, new Uint8Array(a), o);
const fails = (k, a, code = "format", o) =>
  assert.throws(
    () => decode(k, a, o),
    (e) => e instanceof MendiError && e.code === code,
  );
test("V4 maps six explicit characteristics in the vendor namespace", () => {
  assert.equal(mendiProtocol.service, "fc3eabb0-c6c4-49e6-922a-6e551c455af5");
  assert.equal(Object.keys(mendiProtocol.characteristics).length, 6);
  assert.ok(
    Object.values(mendiProtocol.characteristics).every((u) =>
      u.startsWith("fc3eabb"),
    ),
  );
  assert.ok(Object.isFrozen(mendiProtocol.characteristics));
});
test("all sixteen frame fields retain native words and float32", () => {
  const a = [
    ...Array.from({ length: 6 }, (_, i) => scalar(i + 1, -i - 1)).flat(),
    ...float(7, 36.5),
    ...Array.from({ length: 9 }, (_, i) =>
      scalar(i + 8, i % 2 ? -2147483648 : 2147483647),
    ).flat(),
  ];
  const p = decode("frame", a);
  assert.equal(p.fields.length, 16);
  assert.equal(p.present.length, 16);
  assert.deepEqual(
    [
      p.value.acc_x,
      p.value.acc_z,
      p.value.ang_z,
      p.value.temp,
      p.value.ir_l,
      p.value.red_l,
      p.value.amb_p,
    ],
    [-1, -3, -6, 36.5, 2147483647, -2147483648, 2147483647],
  );
  assert.deepEqual([...p.raw], a);
  assert.equal(p.value.hbo, undefined);
  assert.equal(p.timestamp, undefined);
});
test("protobuf omitted defaults remain distinguishable from explicit zeros", () => {
  const p = decode("frame", [8, 0]);
  assert.equal(p.value.ir_l, 0);
  assert.deepEqual(p.present, ["acc_x"]);
  assert.deepEqual(
    p.fields.map((f) => [f.number, f.name, f.start, f.end]),
    [[1, "acc_x", 0, 2]],
  );
});
test("signed int32 four extrema decode from sign-extended and short encodings", () => {
  for (const v of [-2147483648, -1, 0, 2147483647])
    assert.equal(decode("frame", scalar(1, v)).value.acc_x, v);
  assert.equal(decode("frame", scalar(1, 4294967295)).value.acc_x, -1);
});
test("ADC uint32 max and noncanonical bool words preserve original bytes", () => {
  const p = decode("adc", [
    ...scalar(1, 4294967295),
    ...scalar(2, 2),
    ...scalar(3, 1n << 63n),
  ]);
  assert.equal(p.value.voltage, 4294967295);
  assert.equal(p.value.charging, true);
  assert.equal(p.value.usb, true);
  assert.equal(p.fields.length, 3);
});
test("sensor fixed32 preserves high byte, read flag and full register address", () => {
  const p = decode("sensor", [
    ...scalar(1, 1),
    ...scalar(2, 4294967295),
    ...fixed(3, 0xfedcba98),
  ]);
  assert.deepEqual(p.value, {
    read: true,
    address: 4294967295,
    data: 0xfedcba98,
  });
});
test("IMU response retains native read, address and more than ten bytes", () => {
  const bytes = Array.from({ length: 13 }, (_, i) => i),
    p = decode("imu", [...scalar(1, 13), ...scalar(2, 255), ...blob(3, bytes)]);
  assert.equal(p.value.read, 13);
  assert.equal(p.value.address, 255);
  assert.deepEqual([...p.value.data], bytes);
});
test("calibration retains signed offsets, negative zero and state flags", () => {
  const p = decode("calibration", [
    ...float(1, -127),
    ...float(2, 127),
    ...float(3, -0),
    ...scalar(4, 1),
    ...scalar(5, 1),
  ]);
  assert.equal(p.value.offset_l, -127);
  assert.equal(p.value.offset_r, 127);
  assert.ok(Object.is(p.value.offset_p, -0));
  assert.equal(p.value.enable, true);
  assert.equal(p.value.low_power_mode, true);
});
test("float NaN payload and infinity remain raw rather than fabricated zero", () => {
  const p = decode("frame", fixed(7, 0x7fc12345));
  assert.ok(Number.isNaN(p.value.temp));
  assert.equal(new DataView(p.raw.buffer).getUint32(1, true), 0x7fc12345);
  assert.equal(decode("frame", float(7, Infinity)).value.temp, Infinity);
});
test("absent Diagnostics ADC stays absent rather than invented power snapshot", () => {
  const p = decode("diagnostics", [16, 1]);
  assert.equal(p.value.adc, undefined);
  assert.equal(p.value.imu_ok, true);
  assert.equal(p.value.sensor_ok, false);
  assert.equal(p.nested.length, 0);
});
test("duplicate nested ADC occurrences merge present fields including explicit false", () => {
  const p = decode("diagnostics", [
    ...blob(1, [...scalar(1, 3900), 16, 1]),
    ...blob(1, [16, 0, 24, 1]),
    24,
    1,
  ]);
  assert.deepEqual(p.value.adc, { voltage: 3900, charging: false, usb: true });
  assert.equal(p.value.sensor_ok, true);
  assert.equal(p.nested.length, 2);
  assert.equal(p.nested[0].value.charging, true);
  assert.equal(p.nested[1].value.voltage, 0);
  assert.equal(p.nested[1].fields.length, 2);
});
test("empty nested ADC has encoded presence and proto3 defaults", () => {
  const p = decode("diagnostics", blob(1, []));
  assert.deepEqual(p.present, ["adc"]);
  assert.deepEqual(p.value.adc, { voltage: 0, charging: false, usb: false });
});
test("scalar duplicate last wins while every wire occurrence remains ordered", () => {
  const p = decode("frame", [8, 1, 8, 2, 8, 0]);
  assert.equal(p.value.acc_x, 0);
  assert.equal(p.fields.length, 3);
  assert.deepEqual(p.present, ["acc_x"]);
  assert.deepEqual([...p.raw], [8, 1, 8, 2, 8, 0]);
});
test("unknown fields of all four supported wire types remain exact and bounded", () => {
  const a = [
    ...scalar(100, 1n << 63n),
    ...vi(101 * 8 + 1),
    ...Array(8).fill(255),
    ...blob(102, [1, 2, 3]),
    ...fixed(103, 0xffffffff),
  ];
  const p = decode("adc", a);
  assert.equal(p.fields.length, 4);
  assert.ok(p.fields.every((f) => f.name === undefined));
  assert.deepEqual([...p.raw], a);
  assert.deepEqual(
    p.fields.map((f) => f.wireType),
    [0, 1, 2, 5],
  );
  assert.deepEqual(p.value, { voltage: 0, charging: false, usb: false });
});
test("packet owns its input copy including nonzero offset and IMU bytes", () => {
  const input = new Uint8Array([99, 26, 3, 5, 6, 7, 99]),
    p = decodeMendiMessage("imu", input.subarray(1, 6));
  input.fill(0);
  assert.deepEqual([...p.raw], [26, 3, 5, 6, 7]);
  assert.deepEqual([...p.value.data], [5, 6, 7]);
  assert.ok(Object.isFrozen(p.value));
  assert.ok(Object.isFrozen(p.fields));
});
test("empty optical frame rejects but five other proto3 messages retain defaults", () => {
  fails("frame", []);
  for (const k of ["adc", "imu", "sensor", "diagnostics", "calibration"])
    assert.deepEqual(decode(k, []).present, []);
});
test("known fields with mismatched wire types reject", () => {
  for (const k of [
    "frame",
    "adc",
    "imu",
    "sensor",
    "diagnostics",
    "calibration",
  ])
    fails(k, [15, 0]);
  fails("frame", blob(1, [0]));
  fails("diagnostics", [8, 1]);
  fails("sensor", [24, 1]);
});
test("truncated or excessive varints and out-of-range tags reject", () => {
  for (const a of [
    [8, 128],
    [8, ...Array(10).fill(128), 0],
    [8, ...Array(9).fill(255), 2],
    [...vi(1n << 32n), 0],
    [0, 0],
  ])
    fails("frame", a);
});
test("truncated fixed32/fixed64 and impossible lengths reject before reads", () => {
  for (const a of [
    [61, 0, 0, 0],
    [...vi(100 * 8 + 1), 0],
    [26, 3, 1],
    [26, ...vi(1n << 32n)],
  ])
    fails("imu", a);
});
test("uint32 fields reject wide values instead of silently truncating", () => {
  fails("adc", scalar(1, 1n << 32n));
  fails("sensor", scalar(2, 1n << 40n));
});
test("deprecated groups and reserved wire types fail closed", () => {
  for (const wt of [3, 4, 6, 7]) fails("adc", [...vi(100 * 8 + wt), 0]);
});
test("packet byte bounds reject before parsing/copying", () => {
  fails("adc", [8, 1], "capacity", { maxBytes: 1 });
  assert.equal(decode("adc", [8, 1], { maxBytes: 2 }).value.voltage, 1);
});
test("aggregate field budget includes duplicates, unknowns and nested ADC", () => {
  fails("diagnostics", blob(1, [8, 1]), "capacity", { maxFields: 1 });
  assert.equal(
    decode("diagnostics", blob(1, [8, 1]), { maxFields: 2 }).value.adc.voltage,
    1,
  );
  fails("adc", [8, 1, 8, 2], "capacity", { maxFields: 1 });
  fails("adc", scalar(100, 1), "capacity", { maxFields: 1, maxBytes: 1 });
});
test("invalid kinds, bytes and limits reject without transport side effects", () => {
  for (const k of ["__proto__", "toString", "ppg", null])
    assert.throws(() => decodeMendiMessage(k, new Uint8Array()), MendiError);
  assert.throws(() => decodeMendiMessage("adc", [8, 1]), MendiError);
  for (const o of [
    { maxBytes: 0 },
    { maxBytes: 65537 },
    { maxFields: 0 },
    { maxFields: 4097 },
    { maxBytes: NaN },
    null,
  ])
    assert.throws(
      () => decodeMendiMessage("adc", new Uint8Array(), o),
      MendiError,
    );
});
