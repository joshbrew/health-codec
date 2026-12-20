import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseSysmexCs2500Message as parse,
  connectSysmexCs2500,
  sysmexCs2500Device,
  sysmexCs2500Results as results,
  sysmexCs2500PlateletResults as platelet,
} from "../dist/clinical/sysmex-cs2500.js";
import { createHealthApi, consumeHealthStream } from "../dist/api/index.js";
import {
  AstmError,
  astmTextBytes,
  encodeAstmFrame,
} from "../dist/clinical/astm.js";
import { AstmTestPort, tick } from "./fixtures/astm-port.mjs";
import {
  ousProfile,
  ousEvaluations,
  ousApplication,
  ousCapture,
  ousRecords,
  ousRecord,
} from "./fixtures/cs2500-ous.mjs";
const options = (p) => ({
  profile: ousProfile,
  source: {
    targetUserId: "synthetic-owner",
    connectionId: "ous-feed",
    deviceId: "configured-cs2500",
    transport: "serial",
  },
  mode: "passive-tap",
  openPort: () => p,
  closeTimeoutMs: 20,
});
const wrapped = (records) =>
  astmTextBytes(
    [ousRecords[0], ousRecords[1], ousRecords[2], ...records, "L|1|N"].join(
      "\r",
    ) + "\r",
  );
test("explicit profile retains source bytes and default US selection never identifies OUS from the header", () => {
  const m = parse(ousApplication, { profile: ousProfile });
  assert.equal(m.profile, ousProfile);
  assert.deepEqual(m.original.raw, ousApplication);
  assert.equal(parse(ousApplication).profile, "sysmex-cs2500-us-3.01-e1394-97");
  assert.throws(
    () => platelet(parse(ousApplication)),
    (e) => e.code === "input",
  );
  assert.equal(results(m).length, 14);
});
test("all eleven platelet evaluations preserve exact padding,units,native pointers and distinct calculation times", () => {
  const m = parse(ousApplication, { profile: ousProfile }),
    selected = platelet(m),
    evals = selected.filter((r) => r.kind === "evaluation");
  assert.equal(evals.length, 11);
  for (let i = 0; i < 11; i++) {
    const r = evals[i];
    assert.equal(r.parameter, ousEvaluations[i][0]);
    assert.equal(r.result.native.value.raw, ousEvaluations[i][1]);
    assert.equal(r.result.native.units.raw, ousEvaluations[i][2]);
    assert.equal(r.result.native, m.records[i + 4].native);
    assert.equal(r.result.native.status.raw, "");
    assert.equal(
      r.reference.scope,
      i < 9 ? "measurement" : "sample-calculation",
    );
    assert.equal(r.result.test.code, i < 9 ? "671" : "");
    assert.equal(
      r.result.native.completedTime.raw,
      i < 9 ? "20261101010101" : "20261101020202",
    );
    assert.equal(Object.isFrozen(r.reference), true);
  }
});
test("source masks,large words and unexpected units are retained without reference substitution", () => {
  for (const value of [
    "----.-",
    "------",
    "  --.-",
    "9007199254740993",
    "NaN",
    "",
    "   0.0",
  ]) {
    const m = parse(
        wrapped([
          ousRecord("R", {
            2: "1",
            3: "^^^671^~Max^^9",
            4: value,
            5: "SOURCE_UNIT",
            7: "unexpected",
            9: "S",
          }),
        ]),
        { profile: ousProfile },
      ),
      r = platelet(m)[0];
    assert.equal(r.result.native.value.raw, value);
    assert.equal(r.result.native.units.raw, "SOURCE_UNIT");
    assert.equal(r.reference.unit, "%");
    assert.equal(r.result.native.abnormalFlags.raw, "unexpected");
    assert.equal(r.result.native.status.raw, "S");
  }
});
test("same-code evaluations and restarted SetIDs are not merged or deduplicated", () => {
  const record = ousRecord("R", {
      2: "1",
      3: "^^^671^~Max^^A",
      4: "  10.0",
      5: "%",
    }),
    m = parse(wrapped([record, record, record]), { profile: ousProfile }),
    r = platelet(m);
  assert.equal(r.length, 3);
  assert.deepEqual(
    r.map((x) => x.result.recordIndex),
    [3, 4, 5],
  );
});
test("future evaluation labels stay explicit and ordinary unknown assays remain in the full result view", () => {
  const m = parse(
    wrapped([
      ousRecord("R", { 2: "1", 3: "^^^999^~Future^^A", 4: "raw" }),
      ousRecord("R", { 2: "2", 3: "^^^999^Future", 4: "raw" }),
    ]),
    { profile: ousProfile },
  );
  const r = platelet(m);
  assert.equal(r.length, 1);
  assert.equal(r[0].kind, "unknown-evaluation");
  assert.equal(r[0].parameter, "~Future");
  assert.equal(r[0].reference, undefined);
  assert.equal(results(m).length, 2);
});
test("curve outputs retain raw paths and separate source time meanings without file access", () => {
  const r = platelet(parse(ousApplication, { profile: ousProfile })).filter(
    (r) => r.kind === "curve-reference",
  );
  assert.equal(r.length, 2);
  assert.equal(r[0].parameter, "Platelet");
  assert.equal(r[1].parameter, "Superimpose");
  assert.equal(r[1].result.test.code, "");
  assert.equal(r[1].documentedTime, "image-created");
  assert.equal(r[1].result.native.completedTime.raw, "20261101030303");
  assert.ok(r[1].path.includes("&R&"));
  assert.equal(r[0].documentedTime, "measurement-completed");
});
test("all29 documented maximum code/name pairs match while name-only and code-only guesses do not", () => {
  const pairs = [];
  for (const [start, n, prefix] of [
    [671, 7, "ADP"],
    [681, 5, "Epi"],
    [701, 7, "Col"],
    [711, 5, "Ris"],
    [721, 5, "Ara"],
  ])
    for (let i = 0; i < n; i++) {
      let p = i ? prefix + (i + 1) + "%" : prefix + "%";
      if (start === 671 && i >= 5) p = i === 5 ? "APAL-1%" : "APAL-10%";
      if (start === 701 && i >= 5) p = i === 5 ? "CPAL-1%" : "CPAL-5%";
      pairs.push([String(start + i), p]);
    }
  const m = parse(
      wrapped(
        pairs.map(([c, p]) =>
          ousRecord("R", {
            2: "1",
            3: "^^^" + c + "^" + p + "^100.00^9",
            4: "  10.0",
            5: "%",
          }),
        ),
      ),
      { profile: ousProfile },
    ),
    r = platelet(m);
  assert.equal(r.length, 29);
  assert.ok(r.every((v) => v.kind === "maximum"));
  assert.deepEqual(
    r.map((v) => v.reference.code),
    pairs.map((p) => p[0]),
  );
  const wrong = parse(
    wrapped([
      ousRecord("R", { 2: "1", 3: "^^^999^ADP%", 4: "raw" }),
      ousRecord("R", { 2: "1", 3: "^^^671^OTHER", 4: "raw" }),
    ]),
    { profile: ousProfile },
  );
  assert.equal(platelet(wrong).length, 0);
  assert.equal(results(wrong).length, 2);
});
test("known and unknown profile controls reject before native acquisition;parse profile getters never run", async () => {
  for (const value of [null, "ous-3.02", "auto", "sysmex-cn-9.03", 0])
    assert.throws(
      () => parse(ousApplication, { profile: value }),
      (e) => e.code === "input",
    );
  let getters = 0;
  assert.throws(
    () =>
      parse(
        ousApplication,
        Object.defineProperty({}, "profile", {
          get() {
            getters++;
            return ousProfile;
          },
        }),
      ),
    (e) => e.code === "input",
  );
  assert.equal(getters, 0);
  assert.throws(
    () => parse(ousApplication, Object.create({ profile: ousProfile })),
    (e) => e.code === "input",
  );
  let opened = 0;
  await assert.rejects(
    connectSysmexCs2500({
      ...options(null),
      profile: "auto",
      openPort: () => {
        opened++;
      },
    }),
    (e) => e.code === "input",
  );
  const inherited = { ...options(null) };
  delete inherited.profile;
  Object.setPrototypeOf(inherited, { profile: ousProfile });
  await assert.rejects(
    connectSysmexCs2500(inherited),
    (e) => e.code === "input",
  );
  assert.equal(opened, 0);
});
test("native OUS feed and common getters retain the exact profile,port and raw result tree", async () => {
  const p = new AstmTestPort(Uint8Array.of(...ousCapture, ...ousCapture)),
    lab = createHealthApi({ lab: sysmexCs2500Device(options(p)) }).device(
      "lab",
    );
  await lab.start({});
  const connection = lab.api.connection(),
    r = await lab.getEvents();
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.profile, ousProfile);
  assert.equal(r.data.events, r.raw.message);
  assert.equal(platelet(r.data.events).length, 14);
  assert.equal(connection.api.port(), p);
  assert.equal(p.reads, 1);
  await consumeHealthStream(lab.stream("events"), async (x) => {
    assert.equal(x.data.events.profile, ousProfile);
    return false;
  });
  assert.equal(p.reads, 1);
  assert.equal(p.writes.length, 0);
  await lab.disconnect();
  assert.equal(lab.api.lastCloseResult.forced, false);
  assert.equal(connection.stats().application.capacityBytes, 0);
});
test("profile is snapshotted and cannot be changed by common setup", async () => {
  const p = new AstmTestPort(ousCapture),
    input = options(p),
    lab = createHealthApi({ lab: sysmexCs2500Device(input) }).device("lab");
  input.profile = "sysmex-cs2500-us-3.01-e1394-97";
  await assert.rejects(lab.start({ profile: input.profile }));
  await lab.start({});
  assert.equal((await lab.getEvents()).data.events.profile, ousProfile);
  await lab.disconnect();
});
test("fragmented frame and record boundaries use the same canonical parser and preserve source ordering", async () => {
  const p = new AstmTestPort(
      ...Array.from(ousCapture, (b) => Uint8Array.of(b)),
    ),
    c = await connectSysmexCs2500(options(p)),
    b = await c.read();
  assert.equal(b.message.profile, ousProfile);
  assert.deepEqual(b.rawMessage.raw, ousApplication);
  assert.equal(platelet(b.message).length, 14);
  assert.equal(b.frames.length, 18);
  await c.close();
  assert.equal(c.stats().transport.wire.capacityBytes, 0);
});
test("native cleanup and startup cancellation keep OUS profile lifetime semantics", async () => {
  const p = new AstmTestPort(),
    life = new AbortController(),
    c = await connectSysmexCs2500({ ...options(p), signal: life.signal });
  const read = c.read();
  life.abort();
  await assert.rejects(
    read,
    (e) => e instanceof AstmError && e.code === "aborted",
  );
  assert.equal((await c.close()).forced, false);
  await tick();
  assert.equal(p.closed, true);
});
test("4097 OUS reports preserve all platelet rows and cross host event indices without a history queue", async () => {
  const total = 4097,
    perChunk = 16;
  let produced = 0,
    reads = 0,
    closed = false;
  const p = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    async close() {
      closed = true;
      return { forced: false };
    },
    async read() {
      assert.ok(produced < total);
      reads++;
      const count = Math.min(perChunk, total - produced),
        bytes = new Uint8Array(ousCapture.length * count);
      for (let i = 0; i < count; i++)
        bytes.set(ousCapture, i * ousCapture.length);
      produced += count;
      return { bytes, receivedTimeMs: 1000 - reads };
    },
  };
  const c = await connectSysmexCs2500({
    ...options(p),
    maxFrameTextBytes: 128,
    maxRecordBytes: 128,
    maxMessageBytes: 4096,
    maxMessageFrames: 32,
    maxNativeFrameBytes: 4096,
  });
  let last;
  for (let i = 0; i < total; i++) {
    last = await c.read();
    assert.equal(platelet(last.message).length, 14);
    assert.equal(last.message.profile, ousProfile);
    assert.equal(c.stats().application.pendingRecords, 0);
    assert.equal(c.stats().application.capacityBytes, 128);
  }
  assert.equal(reads, 257);
  assert.equal(last.wireEventIndex, 81938);
  assert.equal(c.stats().transport.wire.frames, 73746);
  assert.equal(c.stats().application.messages, total);
  const receipt = await c.close();
  assert.equal(receipt.partialBytes, 1);
  assert.equal(receipt.forced, false);
  assert.equal(c.stats().application.capacityBytes, 0);
  assert.equal(c.stats().transport.wire.capacityBytes, 0);
});
