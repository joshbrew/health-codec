import { test } from "node:test";
import assert from "node:assert/strict";
import { readAhap, writeAhap, AhapError } from "../dist/files/ahap.js";
import { proveAhap } from "./ahap-proof.mjs";
const good = {
  Version: 1,
  Pattern: [
    {
      Event: {
        EventType: "HapticTransient",
        Time: 0,
        EventParameters: [
          { ParameterID: "HapticIntensity", ParameterValue: 0 },
        ],
      },
    },
  ],
};
const check = (fn, code) =>
  assert.throws(
    fn,
    (e) =>
      e instanceof AhapError &&
      e.code === code &&
      !e.message.includes("secret"),
  );
test("portable native AHAP roundtrip", async () =>
  assert.equal(
    (await proveAhap(() => import("../dist/files/ahap.js"))).exactText,
    true,
  ));
test("omitted fields stay omitted, empty pattern and zero preserved", () => {
  const a = readAhap(
    '{"Pattern":[],"metadata":{"zero":0,"no":false,"empty":"","nothing":null}}',
  );
  assert.equal(Object.hasOwn(a.raw, "Version"), false);
  assert.equal(a.raw.metadata.zero, 0);
  assert.equal(a.issues[0].field, "Version");
  assert.equal(
    writeAhap(a.raw),
    "{" +
      '"Pattern":[],"metadata":{"zero":0,"no":false,"empty":"","nothing":null}}',
  );
});
test("all four event types and ten event parameter IDs", () => {
  const ids = [
    "HapticIntensity",
    "HapticSharpness",
    "AttackTime",
    "DecayTime",
    "ReleaseTime",
    "Sustained",
    "AudioBrightness",
    "AudioPan",
    "AudioPitch",
    "AudioVolume",
  ];
  for (const EventType of [
    "HapticTransient",
    "HapticContinuous",
    "AudioContinuous",
    "AudioCustom",
  ]) {
    const a = readAhap(
      writeAhap({
        Version: 1,
        Pattern: [
          {
            Event: {
              EventType,
              Time: 0,
              Duration: 0,
              ...(EventType === "AudioCustom"
                ? { EventWaveformPath: "a.caf" }
                : {}),
              EventParameters: ids.map((ParameterID) => ({
                ParameterID,
                ParameterValue: 0,
              })),
            },
          },
        ],
      }),
    );
    assert.deepEqual(a.issues, []);
  }
});
test("all twelve dynamic IDs and curve ranges", () => {
  const ids = [
    "HapticIntensityControl",
    "HapticSharpnessControl",
    "HapticAttackTimeControl",
    "HapticDecayTimeControl",
    "HapticReleaseTimeControl",
    "AudioBrightnessControl",
    "AudioPanControl",
    "AudioPitchControl",
    "AudioVolumeControl",
    "AudioAttackTimeControl",
    "AudioDecayTimeControl",
    "AudioReleaseTimeControl",
  ];
  const Pattern = ids.flatMap((ParameterID) => [
    { Parameter: { ParameterID, Time: 0, ParameterValue: 0 } },
    {
      ParameterCurve: {
        ParameterID,
        Time: 1,
        ParameterCurveControlPoints: [
          { Time: 0, ParameterValue: 0 },
          { Time: 2, ParameterValue: 1 },
        ],
      },
    },
  ]);
  const a = readAhap(writeAhap({ Version: 1, Pattern }));
  assert.equal(a.summary.parameters, 12);
  assert.equal(a.summary.curves, 12);
  assert.deepEqual(a.issues, []);
});
test("range advisories never clamp or turn normalized values into seconds", () => {
  const a = readAhap(
    '{"Version":1,"Pattern":[{"Event":{"Time":-1,"Duration":-2,"EventType":"HapticContinuous","EventParameters":[{"ParameterID":"AttackTime","ParameterValue":2},{"ParameterID":"Sustained","ParameterValue":0.5}]}}]}',
  );
  assert.equal(a.issues.length, 4);
  assert.equal(a.raw.Pattern[0].Event.EventParameters[0].ParameterValue, 2);
  assert.equal(a.raw.Pattern[0].Event.Duration, -2);
});
test("curve time is relative, unsorted input is reported without reordering", () => {
  const a = readAhap(
    writeAhap({
      Version: 1,
      Pattern: [
        {
          ParameterCurve: {
            Time: 4,
            ParameterID: "AudioPanControl",
            ParameterCurveControlPoints: [
              { Time: 3, ParameterValue: -1 },
              { Time: 1, ParameterValue: 1 },
            ],
          },
        },
      ],
    }),
  );
  assert.equal(a.issues[0].code, "curve-time-order");
  assert.equal(
    a.raw.Pattern[0].ParameterCurve.ParameterCurveControlPoints[0].Time,
    3,
  );
});
test("incomplete, ambiguous and future native structures remain inspectable", () => {
  const a = readAhap(
    '{"Pattern":[{"Event":{},"Parameter":{}},{"ParameterCurve":{}},{"future":true}]}',
  );
  assert.ok(a.issues.some((i) => i.code === "ambiguous-entry"));
  assert.ok(a.issues.some((i) => i.code === "unknown-entry"));
  assert.equal(a.summary.events, 1);
  assert.equal(a.summary.parameters, 1);
});
test("advisory count bounded, including zero detail budget", () => {
  const a = readAhap('{"Pattern":[{"Event":{}}]}', { maxIssues: 1 });
  assert.equal(a.issues.length, 1);
  assert.equal(a.issuesTruncated, true);
  const b = readAhap('{"Pattern":[]}', { maxIssues: 0 });
  assert.equal(b.issues.length, 0);
  assert.equal(b.issuesTruncated, true);
});
test("wrong native field shapes fail without source text", () => {
  for (const s of [
    "{}",
    "[]",
    '{"Pattern":null}',
    '{"Pattern":[null]}',
    '{"Pattern":[{"Event":true}]}',
    '{"Pattern":[{"Event":{"Time":"secret"}}]}',
    '{"Pattern":[{"Event":{"EventParameters":{}}}]}',
    '{"Pattern":[{"Parameter":{"ParameterValue":false}}]}',
    '{"Pattern":[{"ParameterCurve":{"ParameterCurveControlPoints":[2]}}]}',
    '{"Pattern":[{"Event":{"EventWaveformLoopEnabled":1}}]}',
  ])
    check(() => readAhap(s), "format");
});
test("invalid JSON, duplicate nested keys, unsafe integers, nonfinite and lone surrogates rejected", () => {
  for (const s of [
    '{"Pattern":[],}',
    '{"Pattern":[],"secret":NaN}',
    '{"Pattern":[],"secret":1e999}',
    '{"Pattern":[],"secret":9007199254740993}',
    '{"Pattern":[],"secret":"\\ud800"}',
    '{"Pattern":[{"Event":{"Time":0,"Time":1}}]}',
    '\ufeff{"Pattern":[]}',
  ])
    check(() => readAhap(s), "format");
});
test("fatal UTF8 and exact byte view boundaries", () => {
  check(() => readAhap(Uint8Array.of(0xff)), "format");
  const b = new TextEncoder().encode('x{"Pattern":[]}x');
  assert.equal(readAhap(b.subarray(1, b.length - 1)).summary.entries, 0);
});
test("shared memory rejected without reading it", () => {
  if (typeof SharedArrayBuffer !== "undefined")
    check(() => readAhap(new Uint8Array(new SharedArrayBuffer(8))), "input");
});
test("all resource budgets and hard ceilings", () => {
  const text = JSON.stringify(good);
  check(() => readAhap(text, { maxBytes: text.length - 1 }), "capacity");
  check(() => readAhap(text, { maxValues: 4 }), "capacity");
  check(() => readAhap(text, { maxDepth: 2 }), "capacity");
  check(() => readAhap('{"Pattern":[{},{}]}', { maxEntries: 1 }), "capacity");
  check(
    () =>
      readAhap(
        '{"Pattern":[{"ParameterCurve":{"ParameterCurveControlPoints":[{},{}]}}]}',
        { maxControlPoints: 1 },
      ),
    "capacity",
  );
  for (const options of [
    { maxBytes: 16777217 },
    { maxDepth: 65 },
    { maxIssues: 4097 },
    { maxEntries: 0 },
    { maxValues: NaN },
    { unknown: 3 },
    null,
  ])
    check(() => readAhap(text, options), "input");
});
test("UTF8 byte limit includes multi-byte strings", () => {
  const s = '{"Pattern":[],"metadata":"界"}';
  check(() => readAhap(s, { maxBytes: s.length }), "capacity");
});
test("writer handles repeated subtrees without mistaking aliases for cycles", () => {
  const Event = good.Pattern[0].Event;
  assert.equal(
    readAhap(writeAhap({ Version: 1, Pattern: [{ Event }, { Event }] })).summary
      .events,
    2,
  );
});
test("writer rejects cycles, unsupported values and explicit undefined instead of dropping data", () => {
  const cycle = {};
  cycle.self = cycle;
  for (const v of [
    cycle,
    undefined,
    NaN,
    Infinity,
    9007199254740992,
    1n,
    () => 1,
    new Date(),
    new Map(),
    Symbol(),
  ])
    check(() => writeAhap({ Pattern: [], metadata: v }), "input");
  check(() => writeAhap({ Pattern: [], metadata: "\ud800" }), "input");
});
test("writer never calls accessor/toJSON or string coercion", () => {
  let calls = 0;
  const o = { Pattern: [] };
  Object.defineProperty(o, "metadata", {
    enumerable: true,
    get() {
      calls++;
      return 2;
    },
  });
  check(() => writeAhap(o), "input");
  check(
    () =>
      writeAhap({
        Pattern: [],
        toJSON() {
          calls++;
          return {};
        },
      }),
    "input",
  );
  assert.equal(calls, 0);
  const opts = {};
  Object.defineProperty(opts, "maxBytes", {
    enumerable: true,
    get() {
      calls++;
      return 100;
    },
  });
  check(() => readAhap('{"Pattern":[]}', opts), "input");
  assert.equal(calls, 0);
});
test("writer rejects sparse arrays, hidden/symbol fields and extra array props", () => {
  const hole = [];
  hole.length = 1;
  const extra = [];
  extra.x = 1;
  const sym = { Pattern: [], [Symbol()]: 0 };
  const hidden = { Pattern: [] };
  Object.defineProperty(hidden, "secret", { value: 1 });
  for (const doc of [{ Pattern: hole }, { Pattern: extra }, sym, hidden])
    check(() => writeAhap(doc), "input");
});
test("writer output is bounded and shape validated", () => {
  check(() => writeAhap(good, { maxBytes: 30 }), "capacity");
  check(() => writeAhap(good, { maxValues: 3 }), "capacity");
  check(() => writeAhap(good, { maxDepth: 2 }), "capacity");
  check(() => writeAhap({ Pattern: "secret" }), "format");
});
test("raw objects/issues/summaries immutable and no prototype pollution", () => {
  const a = readAhap('{"Pattern":[],"__proto__":{"polluted":true}}');
  assert.equal({}.polluted, undefined);
  assert.equal(a.raw.__proto__.polluted, true);
  assert.throws(() => a.raw.Pattern.push({}), TypeError);
  assert.ok(Object.isFrozen(a.issues[0]));
  assert.ok(Object.isFrozen(a.summary));
});
