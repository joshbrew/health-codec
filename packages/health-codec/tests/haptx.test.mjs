import test from "node:test";
import assert from "node:assert/strict";
import { decodeHaptxRosRecord, haptxRosTopic } from "../dist/local/haptx.js";
import { fixtures, header } from "./fixtures/haptx.mjs";
const code = (code) => (e) => e.code === code;
test("all fourteen pinned ROS record shapes validate without acquiring a runtime", () => {
  for (const [type, value] of Object.entries(fixtures())) {
    const r = decodeHaptxRosRecord(type, value);
    assert.equal(r.type, type);
    assert.equal(r.data, r.raw.value);
    assert.ok(Object.isFrozen(r));
    assert.ok(Object.isFrozen(r.data));
  }
});
test("each finger retains its own frame and signed ROS timestamp components", () => {
  const r = decodeHaptxRosRecord("HaptxState", fixtures().HaptxState);
  for (const [i, key] of ["th", "ff", "mf", "rf", "lf"].entries()) {
    assert.equal(r.data[key].header.stamp.sec, i);
    assert.equal(r.data[key].child_frame_id, key);
  }
  assert.equal(Object.is(r.data.th.transform.translation.x, -0), true);
  assert.equal(r.data.joint_angles, undefined);
});
test("negative ROS time is retained exactly and nanoseconds enforce the ROS range", () => {
  assert.equal(decodeHaptxRosRecord("Header", header).data.stamp.sec, -2);
  for (const stamp of [
    { sec: 2147483648, nanosec: 0 },
    { sec: 0, nanosec: 1e9 },
    { sec: 0, nanosec: -1 },
    { sec: 1.1, nanosec: 0 },
  ])
    assert.throws(() => decodeHaptxRosRecord("Time", stamp), code("format"));
});
test("known float64 and unknown metadata remain unchanged,including IEEE values and bigint", () => {
  const value = fixtures().Vector3;
  value.diagnostics = {
    sequence: 18446744073709551615n,
    bytes: new Uint8Array([0, 255]),
  };
  const r = decodeHaptxRosRecord("Vector3", value);
  assert.ok(Number.isNaN(r.data.y));
  assert.equal(r.data.z, Infinity);
  assert.equal(r.raw.value.diagnostics.sequence, 18446744073709551615n);
  value.diagnostics.bytes[1] = 0;
  assert.equal(r.raw.value.diagnostics.bytes[1], 255);
  assert.ok(Object.isFrozen(r.raw.value.diagnostics));
});
test("typed sequence subviews are owned without copying unrelated backing bytes or changing their type", () => {
  const value = fixtures().TactorState,
    backing = new Float64Array([999, 0.2, 0.4, 888]);
  value.inflation = backing.subarray(1, 3);
  const r = decodeHaptxRosRecord("TactorState", value);
  backing[1] = 77;
  assert.ok(r.data.inflation instanceof Float64Array);
  assert.equal(r.data.inflation.byteLength, 16);
  assert.deepEqual([...r.data.inflation], [0.2, 0.4]);
  assert.ok(r.data.tactor_id instanceof Int32Array);
});
test("ROS declarations,not abbreviated README examples,require the actual headers and nested hand records", () => {
  for (const type of ["FingerBrakeState", "TactorState"]) {
    const value = fixtures()[type];
    delete value.header;
    assert.throws(() => decodeHaptxRosRecord(type, value), code("format"));
  }
  assert.throws(
    () =>
      decodeHaptxRosRecord("FullHandState", {
        tactor_groups: { tactor_group: [], inflation: [] },
      }),
    code("format"),
  );
});
test("parallel arrays are length-matched and ambiguous duplicate IDs/names reject", () => {
  for (const [type, a, b] of [
    ["FingerBrakeState", "name", "activated"],
    ["TactorState", "tactor_id", "inflation"],
    ["TactorGroupState", "tactor_group", "inflation"],
  ]) {
    const value = fixtures()[type];
    value[b] = [];
    assert.throws(() => decodeHaptxRosRecord(type, value), code("format"));
    const duplicate = fixtures()[type],
      id = duplicate[a][0];
    duplicate[a] = [id, id];
    duplicate[b] = type === "FingerBrakeState" ? [true, false] : [0.1, 0.2];
    assert.throws(() => decodeHaptxRosRecord(type, duplicate), code("format"));
  }
});
test("decoding requested inflation does not clamp,authorize or convert it into measured pressure", () => {
  const value = fixtures().TactorState;
  value.inflation = [-2, NaN];
  const r = decodeHaptxRosRecord("TactorState", value);
  assert.equal(r.data.inflation[0], -2);
  assert.ok(Number.isNaN(r.data.inflation[1]));
  assert.equal(r.data.pressure, undefined);
});
test("BioTac values have exactly five entries and side has no invented enum or finger ordering", () => {
  const value = fixtures().BiotacNormalized;
  assert.equal(
    decodeHaptxRosRecord("BiotacNormalized", value).data.side,
    "source-defined",
  );
  value.values = [1, 2, 3, 4];
  assert.throws(
    () => decodeHaptxRosRecord("BiotacNormalized", value),
    code("format"),
  );
});
test("service response remains textual and profile dimensions are not given guessed units", () => {
  const f = fixtures();
  assert.equal(
    decodeHaptxRosRecord("SetProfileRequest", f.SetProfileRequest).data.length,
    17,
  );
  assert.equal(
    decodeHaptxRosRecord("SetProfileResponse", f.SetProfileResponse).data
      .message,
    "driver-defined text",
  );
  assert.throws(
    () => decodeHaptxRosRecord("SetProfileResponse", { success: true }),
    code("format"),
  );
});
test("getter fields,cycles,symbols and class objects reject without invoking user code", () => {
  let calls = 0;
  const getter = { y: 0, z: 0 };
  Object.defineProperty(getter, "x", {
    enumerable: true,
    get() {
      calls++;
      return 1;
    },
  });
  assert.throws(() => decodeHaptxRosRecord("Vector3", getter), code("format"));
  assert.equal(calls, 0);
  const cycle = fixtures().Vector3;
  cycle.extra = cycle;
  assert.throws(() => decodeHaptxRosRecord("Vector3", cycle), code("format"));
  const symbol = fixtures().Vector3;
  symbol[Symbol("x")] = 1;
  assert.throws(() => decodeHaptxRosRecord("Vector3", symbol), code("format"));
  assert.throws(
    () => decodeHaptxRosRecord("Vector3", new Date()),
    code("format"),
  );
});
test("unsafe keys,sparse/custom arrays and wrong typed sequence representations reject", () => {
  const bad = fixtures().Vector3;
  Object.defineProperty(bad, "__proto__", { value: {}, enumerable: true });
  assert.throws(() => decodeHaptxRosRecord("Vector3", bad), code("format"));
  for (const values of [
    new Float32Array(5),
    Array(5),
    Object.assign([1, 2, 3, 4, 5], { extra: 1 }),
  ])
    assert.throws(
      () =>
        decodeHaptxRosRecord("BiotacNormalized", {
          side: "rh",
          values,
          header,
        }),
      code("format"),
    );
});
test("logical bytes,values,depth and sequence bounds apply to unknown fields too", () => {
  const f = fixtures();
  assert.throws(
    () => decodeHaptxRosRecord("Vector3", f.Vector3, { maxBytes: 16 }),
    code("capacity"),
  );
  assert.throws(
    () => decodeHaptxRosRecord("Vector3", f.Vector3, { maxValues: 2 }),
    code("capacity"),
  );
  assert.throws(
    () => decodeHaptxRosRecord("HaptxState", f.HaptxState, { maxDepth: 2 }),
    code("capacity"),
  );
  assert.throws(
    () =>
      decodeHaptxRosRecord("BiotacNormalized", f.BiotacNormalized, {
        maxArrayLength: 4,
      }),
    code("capacity"),
  );
  const v = f.Vector3;
  v.large = "x".repeat(100);
  assert.throws(
    () => decodeHaptxRosRecord("Vector3", v, { maxBytes: 100 }),
    code("capacity"),
  );
});
test("shared memory and overridden typed-array hooks are not accepted or invoked", () => {
  const detached = new Float64Array(0);
  structuredClone(detached, { transfer: [detached.buffer] });
  const empty = fixtures().TactorState;
  empty.tactor_id = [];
  empty.inflation = detached;
  assert.throws(() => decodeHaptxRosRecord("TactorState", empty), code("format"));
  if (typeof SharedArrayBuffer !== "undefined") {
    const v = fixtures().BiotacNormalized;
    v.values = new Float64Array(new SharedArrayBuffer(40));
    assert.throws(
      () => decodeHaptxRosRecord("BiotacNormalized", v),
      code("format"),
    );
  }
  let calls = 0;
  const v = fixtures().BiotacNormalized;
  Object.defineProperty(v.values, Symbol.iterator, {
    value: () => {
      calls++;
      throw Error("private");
    },
  });
  assert.throws(
    () => decodeHaptxRosRecord("BiotacNormalized", v),
    code("format"),
  );
  assert.equal(calls, 0);
});
test("invalid bounds,unknown types and root JSON/text input reject explicitly", () => {
  for (const options of [
    { maxBytes: null },
    { maxValues: 0 },
    { maxDepth: 65 },
    { maxArrayLength: 65537 },
    { extra: 1 },
  ])
    assert.throws(
      () => decodeHaptxRosRecord("Vector3", fixtures().Vector3, options),
      code("input"),
    );
  assert.throws(() => decodeHaptxRosRecord("Unknown", {}), code("input"));
  assert.throws(
    () => decodeHaptxRosRecord("Vector3", '{"x":1,"y":2,"z":3}'),
    code("format"),
  );
});
test("eight control topic conventions are explicit and no sensor/service endpoints are invented", () => {
  for (const side of ["rh", "lh"])
    for (const channel of [
      "brake_state",
      "tactor_state",
      "tactor_group_state",
      "hand_state",
    ])
      assert.equal(haptxRosTopic(side, channel), `/haptx/${side}/${channel}`);
  assert.throws(() => haptxRosTopic("right", "brake_state"), code("input"));
  assert.throws(() => haptxRosTopic("rh", "state"), code("input"));
});
