import test from "node:test";
import assert from "node:assert/strict";
import {
  WeartDecoder,
  WeartError,
  decodeWeartMessage,
  encodeWeartCommand,
  weartCommandScope,
  weartTextures,
} from "../dist/local/weart.js";
import {
  jsonFixtures,
  commands,
  g1,
  pro,
  tracking,
  status,
  proStatus,
} from "./fixtures/weart.mjs";
const utf8 = new TextEncoder(),
  text = new TextDecoder(),
  decode = (v) =>
    decodeWeartMessage(typeof v === "string" ? v : JSON.stringify(v));
test("native output vectors preserve signed zero rather than silently replacing a component", () => {
  for (const command of [
    { type: "force", force: [0.5, -0, 0], handSide: "LEFT", point: "THUMB" },
    {
      type: "texture",
      index: 0,
      velocity: [0.5, -0, 0.1],
      volume: 10,
      handSide: "LEFT",
      point: "THUMB",
    },
  ]) {
    const f = decode(
      new TextDecoder().decode(encodeWeartCommand(command)).slice(0, -1),
    );
    assert.ok(
      Object.is(
        (f.message.type === "force"
          ? f.message.data.force
          : f.message.data.velocity)[1],
        -0,
      ),
    );
  }
});
test("all28 documented message families decode without a runtime or transport", () => {
  const seen = new Set();
  for (const command of commands) {
    const wire = text.decode(encodeWeartCommand(command));
    assert.ok(wire.endsWith("~"));
    const f = decode(wire.slice(0, -1));
    assert.equal(f.message.known, true);
    seen.add(f.message.type);
  }
  for (const message of jsonFixtures) seen.add(decode(message).message.type);
  for (const raw of [
    "CalibrationStatus:0:1",
    "CalibrationResult:1:0",
    "Tracking:TrackType1:1:2:3:4:5:6:7:8",
  ])
    seen.add(decode(raw).message.type);
  assert.equal(seen.size, 28);
});
test("known payloads retain missing/null fields, unknown extensions and frozen native JSON", () => {
  const f = decode(g1);
  assert.equal(f.message.data.index, null);
  assert.equal(Object.hasOwn(f.message.data, "middle"), false);
  assert.equal(f.message.data.extension.notRemoved, true);
  assert.equal(Object.isFrozen(f.message.data), true);
  assert.equal(decode(pro).message.data.annular.accelerometer.x, 1.25);
  assert.equal(
    Object.hasOwn(decode(pro).message.data.annular, "timeOfFlight"),
    false,
  );
});
test("full Pro quaternion,closures,master/node warnings and calibration date are unedited", () => {
  const a = decode(tracking),
    b = decode(proStatus);
  assert.deepEqual(
    { ...a.message.data.wrist.quaternion },
    { x: 0, y: 0, z: 0, w: 1 },
  );
  assert.equal(a.message.data.annular.closure, 0.4);
  assert.equal(b.message.data.devices[0].master.buttonPushed, true);
  assert.equal(b.message.data.devices[0].nodes[0].adcFault, true);
  assert.equal(b.message.data.devices[0].nodes[0].tofFault, true);
  assert.equal(
    b.message.data.devices[0].sensorsCalibDate,
    "2026-11-03T12:13:14.123Z",
  );
});
test("both middleware status IDs share native optional Pro fields and retain future status strings", () => {
  for (const type of ["MW_STATUS", "WA_STATUS"]) {
    const f = decode({
      ...status,
      type,
      data: { ...status.data, status: "FUTURE_STATE" },
    });
    assert.equal(f.message.data.sensorOnMask, true);
    assert.equal(f.message.data.status, "FUTURE_STATE");
    assert.equal(f.message.data.warningCode, 102);
  }
});
test("native CSV fields and bytes remain exact while numbers project into the sole typed envelope", () => {
  const raw = "force:0.250000:-0.0:1e-3:LEFT:THUMB";
  const f = decode(raw);
  assert.equal(f.rawText, raw);
  assert.equal(text.decode(f.rawBytes), raw);
  assert.deepEqual(f.message.fields, [
    "0.250000",
    "-0.0",
    "1e-3",
    "LEFT",
    "THUMB",
  ]);
  assert.ok(Object.is(f.message.data.force[1], -0));
});
test("DEFAULT Tracking accepts actual bare/empty markers and never invents abduction", () => {
  for (const raw of ["Tracking:1:2:3:4:5:6:7:8", "Tracking::1:2:3:4:5:6:7:8"]) {
    const d = decode(raw).message.data;
    assert.equal(d.tracking, "DEFAULT");
    assert.equal(d.RIGHT.thumb, 1);
    assert.equal(d.LEFT.palm, 8);
    assert.equal(Object.hasOwn(d.LEFT, "thumbAbduction"), false);
  }
});
test("TrackType1 ordering and calibration result unknown codes retain native meaning", () => {
  const d = decode("Tracking:TrackType1:1:2:3:4:5:6:7:8").message.data;
  assert.equal(d.RIGHT.index, 1);
  assert.equal(d.RIGHT.thumb, 2);
  assert.equal(d.LEFT.thumbAbduction, 7);
  assert.equal(decode("CalibrationResult:0:0").message.data.success, true);
  assert.equal(decode("CalibrationResult:1:1").message.data.success, false);
  assert.equal(decode("CalibrationResult:1:2").message.data.success, null);
});
test("unknown JSON/CSV records are preserved instead of becoming fake device data", () => {
  const a = decode({ type: "NEW_EVENT", data: { future: 7 } }),
    b = decode("future:a:b");
  assert.equal(a.message.known, false);
  assert.equal(a.message.native.data.future, 7);
  assert.equal(b.message.known, false);
  assert.deepEqual(b.message.fields, ["a", "b"]);
});
test("every byte split,including UTF-8 code points and JSON boundaries,round-trips without coalescing loss", () => {
  const bytes = utf8.encode(
    JSON.stringify(status) + "~force:.25:0:0:LEFT:THUMB~",
  );
  for (let split = 0; split <= bytes.length; split++) {
    const d = new WeartDecoder(),
      frames = [
        ...d.push(bytes.subarray(0, split)),
        ...d.push(bytes.subarray(split)),
      ];
    d.finish();
    assert.equal(frames.length, 2);
    assert.equal(frames[0].rawText, JSON.stringify(status));
    assert.equal(frames[1].message.type, "force");
  }
});
test("one-byte chunks,empty delimiters and input mutation retain independent snapshots", () => {
  const bytes = utf8.encode("~~" + JSON.stringify(g1) + "~"),
    d = new WeartDecoder(),
    out = [];
  for (const byte of bytes) out.push(...d.push(new Uint8Array([byte])));
  bytes.fill(0);
  d.finish();
  assert.equal(out.length, 1);
  assert.equal(out[0].message.data.thumb.timeOfFlight.distance, 77);
  assert.equal(d.stats().emptyFrames, 2);
  assert.equal(d.stats().finished, true);
  assert.throws(
    () => d.push(new Uint8Array()),
    (e) => e.code === "closed",
  );
});
for (const raw of [
  "Tracking:TrackType1:1:2:3:4:5:6:7",
  "Tracking:1:2:3:4:5:6:7:256",
  "temperature:NaN:LEFT:THUMB",
  "force:1junk:0:0:LEFT:THUMB",
  "force:1:0:0:left:THUMB",
  "texture:1:0:0:1:100:LEFT",
  "CalibrationStatus:LEFT:1",
  "StopFromClient:extra",
  '{"type":"RAW_DATA","ts":1,"data":{"handSide":"MAYBE"}}',
  '{"type":"MW_STATUS","ts":1.5,"data":{}}',
  '{"type":"MW_STATUS","ts":1,"ts":2,"data":{}}',
  '{"type":"MW_STATUS","ts":9007199254740993,"data":{}}',
])
  test("reject malformed native record " + raw.slice(0, 42), () => {
    assert.throws(
      () => decode(raw),
      (e) => e instanceof WeartError && e.code === "format",
    );
  });
test("fatal UTF-8,truncated EOF,overflow and malformed batches latch visible failure", () => {
  for (const bytes of [
    new Uint8Array([0xc3, 126]),
    utf8.encode("temperature:NaN:LEFT:THUMB~"),
  ]) {
    const d = new WeartDecoder();
    assert.throws(() => d.push(bytes));
    assert.equal(d.stats().failed, true);
    assert.throws(() => d.push(utf8.encode("StopFromClient~")));
  }
  const partial = new WeartDecoder();
  partial.push(utf8.encode("Tracking:"));
  assert.throws(
    () => partial.finish(),
    (e) => e.code === "truncated",
  );
  assert.throws(
    () => partial.finish(),
    (e) => e.code === "truncated",
  );
  const small = new WeartDecoder({ maxFrameBytes: 2 });
  assert.throws(
    () => small.push(utf8.encode("xxx")),
    (e) => e.code === "capacity",
  );
});
test("frame and chunk limits count bytes,not UTF-16 characters; JSON strings need upstream delimiter escaping", () => {
  assert.throws(
    () => decodeWeartMessage("é", { maxFrameBytes: 1 }),
    (e) => e.code === "capacity",
  );
  assert.throws(
    () => new WeartDecoder({ maxChunkBytes: 1 }).push(new Uint8Array(2)),
    (e) => e.code === "capacity",
  );
  assert.throws(
    () => new WeartDecoder({ maxFramesPerPush: 1 }).push(utf8.encode("a~b~")),
    (e) => e.code === "capacity",
  );
  const f = decode('{"type":"NOTE","data":{"text":"\\u007e"}}');
  assert.equal(f.message.native.data.text, "~");
  assert.throws(() => decode('{"type":"NOTE","data":{"text":"~"}}'));
});
for (const command of [
  { type: "temperature", level: 2, handSide: "LEFT", point: "THUMB" },
  { type: "force", force: [NaN, 0, 0], handSide: "LEFT", point: "THUMB" },
  { type: "force", force: [1, 2], handSide: "LEFT", point: "THUMB" },
  {
    type: "texture",
    index: 22,
    velocity: [0, 0, 0],
    volume: 100,
    handSide: "LEFT",
    point: "THUMB",
  },
  {
    type: "texture",
    index: 0,
    velocity: [0, 0, 0],
    volume: 101,
    handSide: "LEFT",
    point: "THUMB",
  },
  { type: "stopForce", handSide: "BOTH", point: "THUMB" },
  { type: "stopForce", handSide: "LEFT", point: "RING" },
  {
    type: "StartFromClient",
    tracking: "WEART_HAND",
    clientType: "x~StopFromClient",
    clientVersion: "1",
  },
  { type: "MW_GET_STATUS", ts: NaN },
  { type: "StopFromClient", extra: 1 },
])
  test(
    "reject invalid command " + command.type + " " + JSON.stringify(command),
    () => {
      assert.throws(
        () => encodeWeartCommand(command),
        (e) => e.code === "input",
      );
    },
  );
test("all texture IDs,explicit255,native vectors and command scopes avoid hidden changes", () => {
  assert.equal(Object.keys(weartTextures).length, 22);
  for (const index of [...Object.values(weartTextures), 255]) {
    const command = {
      type: "texture",
      index,
      velocity: [0.1, 0.2, 0.3],
      volume: 33,
      handSide: "LEFT",
      point: "PALM",
    };
    const f = decode(text.decode(encodeWeartCommand(command)).slice(0, -1));
    assert.equal(f.message.data.index, index);
    assert.deepEqual(f.message.data.velocity, [0.1, 0.2, 0.3]);
  }
  assert.equal(weartCommandScope({ type: "MW_GET_STATUS", ts: 1 }), "query");
  assert.equal(
    weartCommandScope({ type: "RAW_DATA_ON", ts: 1 }),
    "middleware-control",
  );
  assert.equal(
    weartCommandScope({ type: "stopForce", handSide: "LEFT", point: "THUMB" }),
    "target-output",
  );
});
test("own-data validation never invokes getters and never accepts a shared producer buffer", () => {
  let invoked = 0;
  const request = { type: "temperature", handSide: "LEFT", point: "THUMB" };
  Object.defineProperty(request, "level", {
    enumerable: true,
    get() {
      invoked++;
      return 0.5;
    },
  });
  assert.throws(
    () => encodeWeartCommand(request),
    (e) => e.code === "input",
  );
  assert.equal(invoked, 0);
  const options = {};
  Object.defineProperty(options, "maxFrameBytes", {
    enumerable: true,
    get() {
      invoked++;
      return 1;
    },
  });
  assert.throws(
    () => decodeWeartMessage("a", options),
    (e) => e.code === "input",
  );
  assert.equal(invoked, 0);
  if (typeof SharedArrayBuffer !== "undefined")
    assert.throws(
      () => new WeartDecoder().push(new Uint8Array(new SharedArrayBuffer(2))),
      (e) => e.code === "input",
    );
});
