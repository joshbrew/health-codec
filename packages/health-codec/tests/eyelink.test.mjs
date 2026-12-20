import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHealthApi } from "../dist/api/index.js";
import {
  eyeLinkSchemas,
  eyeLinkEyeSchema,
  eyeLinkSourceDevice,
  snapshotEyeLinkBatch,
  snapshotEyeLinkProfile,
  eyeLinkMissingData,
} from "../dist/local/eyelink.js";
import { batch, record, profile, source } from "./fixtures/eyelink.mjs";
const error = (code) => (e) => e.code === code;

test("every selected getter is a real zero-argument public SDK2.2.596 method, including inherited event methods", () => {
  const facts = JSON.parse(
    readFileSync(
      new URL("./fixtures/eyelink-sdk-surface.json", import.meta.url),
    ),
  );
  const methods = (name) =>
    Object.assign(
      {},
      ...facts.classes[name].bases.map(methods),
      facts.classes[name].methods,
    );
  for (const [kind, name] of Object.entries({
    sample: "Sample",
    eyeEvent: "EyeEventEx",
    raw: "rawSample",
    message: "MessageEvent",
    button: "ButtonEvent",
    input: "IOEvent",
    lost: "LostDataEvent",
    eye: "SampleData",
  })) {
    const available = methods(name);
    for (const key of Object.keys(
      kind === "eye" ? eyeLinkEyeSchema : eyeLinkSchemas[kind],
    )) {
      assert.ok(available[key], `${name}.${key}`);
      assert.equal(available[key].required, 0);
      assert.deepEqual(available[key].arguments, []);
      const shape = (kind === "eye" ? eyeLinkEyeSchema : eyeLinkSchemas[kind])[
        key
      ];
      if (available[key].tupleLength !== undefined) {
        assert.equal(
          shape,
          available[key].tupleLength === 2 ? "xy" : "xyz",
          `${name}.${key} tuple shape`,
        );
        assert.ok([2, 3].includes(available[key].tupleLength));
      }
    }
  }
  assert.equal(
    facts.wheelSha256,
    "ae37f834e58ad02ce4b23200ee066556db2ce0026439aa60c6a3ac6742d9c87d",
  );
  assert.equal(facts.constants.MISSING_DATA, eyeLinkMissingData);
  for (const [key, value] of Object.entries({
    SAMPLE_TYPE: 200,
    STARTBLINK: 3,
    ENDBLINK: 4,
    STARTSACC: 5,
    ENDSACC: 6,
    STARTFIX: 7,
    ENDFIX: 8,
    FIXUPDATE: 9,
    MESSAGEEVENT: 24,
    BUTTONEVENT: 25,
    INPUTEVENT: 28,
    LOSTDATAEVENT: 63,
  }))
    assert.equal(facts.constants[key], value);
});
test("all seven selected record shapes admit, clone and retain native missing/invalid values", () => {
  const b = batch(...Object.keys(eyeLinkSchemas).map((k, i) => record(k, i)));
  b.records[0].data.getLeftEye.getPupilSize = NaN;
  b.records[0].data.getRightEye = null;
  b.records[0].data.getTime = 9223372036854775807n;
  b.records[1].data.getTime = 1; // source clocks need not be increasing
  b.records[2].data.getLeftPupilArea = Infinity;
  const out = snapshotEyeLinkBatch(b, source);
  assert.equal(out.records[0].data.getTime, 9223372036854775807n);
  assert.ok(Number.isNaN(out.records[0].data.getLeftEye.getPupilSize));
  assert.equal(out.records[0].data.getRightEye, null);
  assert.ok(Object.is(out.records[0].data.getLeftEye.getGaze[0], -0));
  assert.equal(out.records[0].data.getLeftEye.getGaze[1], -32768);
  assert.equal(out.records[2].data.getLeftPupilArea, Infinity);
  assert.equal(out.records[3].data.getText, "native\u0000message");
  b.records[0].data.getLeftEye.getGaze[1] = 123;
  assert.equal(out.records[0].data.getLeftEye.getGaze[1], -32768);
});
test("source mismatch and wrong event discriminants reject without kind coercion", () => {
  const b = batch();
  b.source.targetUserId = "other";
  assert.throws(() => snapshotEyeLinkBatch(b, source), error("ownership"));
  for (const kind of Object.keys(eyeLinkSchemas).filter((k) => k !== "raw")) {
    const r = record(kind);
    r.data.getType = -1;
    assert.throws(
      () => snapshotEyeLinkBatch(batch(r), source),
      error("format"),
    );
  }
  assert.throws(
    () => snapshotEyeLinkBatch(batch({ ...record(), kind: "parser" }), source),
    error("format"),
  );
});
test("sparse arrays, hidden/extra keys, accessors and exotic objects reject without calling getters", () => {
  let called = 0;
  for (const mutate of [
    (b) => {
      b.records = Array(1);
    },
    (b) => {
      b.records.note = "unmapped";
    },
    (b) => {
      b.records[0].data.getPPD = Array(2);
    },
    (b) => {
      Object.defineProperty(b.records[0].data, "getTime", {
        get() {
          called++;
          return 1;
        },
        enumerable: true,
      });
    },
    (b) => {
      Object.defineProperty(b, "secret", { value: true });
    },
    (b) => {
      b.records[0].data.extra = 1;
    },
    (b) => {
      b.records[0].data[Symbol()] = 1;
    },
    (b) => {
      Object.setPrototypeOf(b.records[0].data, { sdk: true });
    },
    (b) => {
      Object.defineProperty(b.records, "0", {
        get() {
          called++;
          return record();
        },
        enumerable: true,
      });
    },
  ]) {
    const b = batch();
    mutate(b);
    assert.throws(() => snapshotEyeLinkBatch(b, source), error("format"));
  }
  assert.equal(called, 0);
});
test("record/coordinate/text/head/button/time and clock budgets reject explicitly", () => {
  for (const mutate of [
    (b) => {
      b.records = [];
    },
    (b) => {
      b.records = Array.from({ length: 65 }, (_, i) => record("sample", i));
    },
    (b) => {
      b.records[0].sequence = -1;
    },
    (b) => {
      b.records.push(record());
    },
    (b) => {
      b.records[0].data.getPPD = [1, 2, 3];
    },
    (b) => {
      b.records[0].data.getHData = Array(65).fill(0);
    },
    (b) => {
      b.records[0].data.getTime = Number.MAX_SAFE_INTEGER + 1;
    },
    (b) => {
      b.clock.epoch = "unix";
    },
    (b) => {
      b.clock.unit = "us";
    },
  ]) {
    const b = batch();
    mutate(b);
    assert.throws(() => snapshotEyeLinkBatch(b, source), error("format"));
  }
  const m = record("message");
  m.data.getText = "a".repeat(4097);
  assert.throws(() => snapshotEyeLinkBatch(batch(m), source), error("format"));
  const b = record("button");
  b.data.getButtons = Array(9).fill(0);
  assert.throws(() => snapshotEyeLinkBatch(batch(b), source), error("format"));
});
function device(read) {
  let closed = false,
    closes = 0;
  const native = {
    source,
    metadata: () => profile,
    read,
    get closed() {
      return closed;
    },
    close() {
      closed = true;
      closes++;
      return { clean: true };
    },
    nativeTool() {
      return "host-specific";
    },
  };
  const d = createHealthApi({
    eyes: eyeLinkSourceDevice({
      source,
      address: profile.address,
      connect: () => native,
    }),
  }).device("eyes");
  return { d, native, closes: () => closes };
}
test("common getters preserve complete raw mixed batches and exact native handle without background reads", async () => {
  let pulls = 0;
  const { d, native, closes } = device(async () => {
    pulls++;
    return batch(record("sample", pulls * 2), record("lost", pulls * 2 + 1));
  });
  await d.start({});
  assert.equal(pulls, 0);
  assert.equal(d.api.connection(), native);
  assert.equal(d.api.connection().nativeTool(), "host-specific");
  const p = await d.getPupil();
  assert.equal(p.status, "ok");
  assert.equal(p.data.pupil.records[0].left, 0);
  assert.equal(p.data.pupil.unit, "native-arbitrary");
  assert.equal(p.raw.records[1].kind, "lost");
  const e = await d.getEvents();
  assert.equal(e.data.events.records[0].kind, "lost");
  assert.equal(e.raw.records[0].kind, "sample");
  const m = await d.getProfile();
  assert.equal(m.data.profile.pupilUnit, "unknown");
  assert.equal(pulls, 2);
  await d.disconnect();
  assert.equal(closes(), 1);
  assert.deepEqual(d.api.lastCloseResult, { clean: true });
});
test("replayed acquisition sequence fails and closes rather than silently sorting native time", async () => {
  const { d, closes } = device(async () => batch());
  await d.start({});
  assert.equal((await d.getGaze()).status, "ok");
  assert.notEqual((await d.getGaze()).status, "ok");
  assert.equal(closes(), 1);
});
test("one mixed cursor cannot be consumed simultaneously through different common getters", async () => {
  let release;
  const wait = new Promise((r) => {
    release = r;
  });
  const { d } = device(async () => {
    await wait;
    return batch();
  });
  await d.start({});
  const a = d.getGaze();
  assert.notEqual((await d.getPupil()).status, "ok");
  release();
  await a;
  await d.disconnect();
});
test("profile address pin and explicit pupil semantics are admitted without a guessed millimetre conversion", () => {
  assert.deepEqual(snapshotEyeLinkProfile(profile, profile.address), profile);
  assert.throws(
    () => snapshotEyeLinkProfile(profile, "other"),
    error("ownership"),
  );
  assert.throws(
    () =>
      snapshotEyeLinkProfile({ ...profile, pupilUnit: "mm" }, profile.address),
    error("format"),
  );
});

test("exported schemas cannot mutate the admission policy", () => {
  assert.ok(Object.isFrozen(eyeLinkSchemas));
  assert.ok(Object.isFrozen(eyeLinkEyeSchema));
  for (const schema of Object.values(eyeLinkSchemas))
    assert.ok(Object.isFrozen(schema));
  assert.throws(() => {
    eyeLinkSchemas.sample.getTime = "text";
  }, TypeError);
});
test("registration pins source and endpoint; nonempty remote setup cannot replace them", async () => {
  let connects = 0,
    closed = false;
  const selected = { ...source },
    options = {
      source: selected,
      address: profile.address,
      connect: () => {
        connects++;
        return {
          source,
          closed,
          metadata: () => profile,
          read: async () => batch(),
          close() {
            closed = true;
          },
        };
      },
    };
  const definition = eyeLinkSourceDevice(options);
  options.address = "other";
  selected.targetUserId = "other";
  const d = createHealthApi({ eyes: definition }).device("eyes");
  assert.notEqual((await d.setup({ address: "other" })).status, "ready");
  assert.equal(connects, 0);
  await d.start({});
  assert.equal((await d.getGaze()).status, "ok");
  await d.disconnect();
  assert.equal(closed, true);
});
test("foreign connection source closes before common readiness", async () => {
  let closed = false;
  const d = createHealthApi({
    eyes: eyeLinkSourceDevice({
      source,
      address: profile.address,
      connect: () => ({
        source: { ...source, deviceId: "other" },
        closed: false,
        metadata: () => profile,
        read: async () => {
          throw new Error("must not read");
        },
        close() {
          closed = true;
        },
      }),
    }),
  }).device("eyes");
  assert.notEqual((await d.setup({})).status, "ready");
  assert.equal(closed, true);
});
test("aborting an idle common pull settles and closes its owned session", async () => {
  const controller = new AbortController();
  const { d, closes } = device(async () => {
    controller.abort();
    return null;
  });
  await d.start({});
  assert.notEqual(
    (await d.getGaze({ signal: controller.signal })).status,
    "ok",
  );
  assert.equal(closes(), 1);
});
test("unrelated-only and failing native reads cannot leave an endless hot poll or open session", async () => {
  let count = 0;
  const a = device(async () => batch(record("message", count++)));
  await a.d.start({});
  assert.notEqual((await a.d.getGaze()).status, "ok");
  assert.ok(count <= 65);
  assert.equal(a.closes(), 1);
  const b = device(async () => {
    throw new Error("synthetic native fault");
  });
  await b.d.start({});
  assert.notEqual((await b.d.getGaze()).status, "ok");
  assert.equal(b.closes(), 1);
});
