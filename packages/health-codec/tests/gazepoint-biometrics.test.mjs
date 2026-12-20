import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHealthApi } from "../dist/api/index.js";
import {
  GazepointError,
  decodeGazepointMessage as decode,
  createGazepointDecoder,
  encodeGazepointCommand as encode,
  gazepointReply,
  gazepointDevice,
  connectGazepoint,
  gazepointEvents,
} from "../dist/local/gazepoint.js";
const fixture = JSON.parse(
  await readFile(
    new URL("./fixtures/gazepoint-2021-reference.json", import.meta.url),
    "utf8",
  ),
);
const bytes = (s) => new TextEncoder().encode(s),
  text = (b) => new TextDecoder().decode(b),
  code = (c) => (e) => e instanceof GazepointError && e.code === c;
const source = {
  targetUserId: "fixture-user",
  connectionId: "fixture-session",
  deviceId: "fixture-gpb",
  transport: "tcp",
};
function fake(onWrite = () => {}) {
  let closed = false,
    waiting;
  const chunks = [],
    writes = [];
  const push = (b) => {
    const part = {
      bytes: typeof b === "string" ? bytes(b) : b,
      receivedTimeMs: 123,
    };
    if (waiting) {
      const w = waiting;
      waiting = undefined;
      w.resolve(part);
    } else chunks.push(part);
  };
  const port = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    async read() {
      if (closed) throw new GazepointError("closed");
      if (chunks.length) return chunks.shift();
      return new Promise((resolve, reject) => (waiting = { resolve, reject }));
    },
    async write(b) {
      writes.push(text(b));
      await onWrite(text(b), push);
    },
    async close() {
      closed = true;
      waiting?.reject(new GazepointError("closed"));
      waiting = undefined;
      return { forced: false };
    },
  };
  return { port, push, writes };
}
const options = (f) => ({
  source,
  openPort: () => f.port,
  timeoutMs: 250,
  closeTimeoutMs: 20,
});

test("independent2021 XML fixture decodes all66 fields, native units, HR validity and exact original attributes", () => {
  const r = decode(bytes(fixture.record));
  assert.equal(r.tag, "REC");
  assert.equal(Object.keys(r.data).length, 66);
  const comparable = { ...r.data, TIME_TICK: String(r.data.TIME_TICK) };
  assert.deepEqual(comparable, fixture.expected);
  assert.deepEqual({ ...r.attributes }, fixture.attributes);
  assert.equal(r.data.HRV, 0);
  assert.equal(r.data.GSR, 67296);
  assert.equal(r.data.HRP, -32768);
  assert.equal(r.data.LPMM, 3.25);
  assert.equal(r.data.LPUPILD, 0.0032);
  assert.equal(r.data.LPD, 14.5);
  assert.equal(r.attributes.FUTURE_MODE, "unknown & preserved");
});
test("every2021 XML byte split, UTF8 entity and UPDATE coalescing preserve exact raw messages", () => {
  const raw = bytes(fixture.record + fixture.update);
  for (let split = 0; split <= raw.length; split++) {
    const out = [],
      d = createGazepointDecoder();
    d.feed(raw.subarray(0, split), (m) => out.push(m));
    d.feed(raw.subarray(split), (m) => out.push(m));
    assert.equal(out.length, 2);
    assert.equal(out[0].data.DIAL, 0.625);
    assert.equal(out[1].tag, "UPDATE");
    assert.equal(text(out[1].raw), fixture.update);
  }
});
test("new integer and boolean fields are strict while invalid native zero/out-of-range values remain inspectable", () => {
  for (const [k, value] of [
    ["HR", "53.5"],
    ["GSR", "1.5"],
    ["HRP", "NaN"],
    ["BKID", "9007199254740992"],
    ["HRV", "2"],
    ["GSRV", "true"],
    ["LPMMV", "-1"],
    ["TTLV", "yes"],
    ["PIXV", ".5"],
  ])
    assert.throws(
      () => decode(bytes(`<REC ${k}="${value}"/>\r\n`)),
      code("format"),
    );
  assert.deepEqual(
    decode(
      bytes(
        '<REC HR="0" HRV="0" GSR="0" GSRV="0" DIAL="1.5" TTL0="-1" TTL1="9"/>\r\n',
      ),
    ).data,
    { DIAL: 1.5, GSR: 0, GSRV: 0, HR: 0, HRV: 0, TTL0: -1, TTL1: 9 },
  );
});
test("2021 controls have exact native parameters and preserve optional ACK metadata", () => {
  assert.equal(
    text(encode("SET", "USER_DATA", { VALUE: "trial<&", DUR: 1 })),
    '<SET ID="USER_DATA" VALUE="trial&lt;&amp;" DUR="1" />\r\n',
  );
  assert.equal(
    text(encode("SET", "TRACKER_DISPLAY", { STATE: 0, TRAY: 1 })),
    '<SET ID="TRACKER_DISPLAY" STATE="0" TRAY="1" />\r\n',
  );
  assert.equal(
    text(encode("SET", "TRACKER_ID", { ACTIVE_ID: 2 })),
    '<SET ID="TRACKER_ID" ACTIVE_ID="2" />\r\n',
  );
  const reply = (id, a) =>
    gazepointReply(id, decode(bytes(`<ACK ID="${id}" ${a}/>\r\n`))).data;
  assert.deepEqual(reply("PRODUCT_ID", 'VALUE="GP3HD" BUS="USB3" RATE="150"'), {
    VALUE: "GP3HD",
    BUS: "USB3",
    RATE: "150",
  });
  assert.deepEqual(reply("USER_DATA", 'VALUE="trial" DUR="1"'), {
    VALUE: "trial",
    DUR: 1,
  });
  assert.deepEqual(reply("TRACKER_DISPLAY", 'STATE="0" TRAY="1"'), {
    STATE: 0,
    TRAY: 1,
  });
  assert.deepEqual(
    reply("TRACKER_ID", 'ACTIVE_ID="1" MAX_ID="2" SEARCH="NONE"'),
    { ACTIVE_ID: 1, MAX_ID: 2, SEARCH: "NONE" },
  );
  assert.deepEqual(reply("MARKER_PIX", 'VALUE="7.16" STATE="1"'), {
    VALUE: 7.16,
    STATE: 1,
  });
  assert.deepEqual(reply("AAC_FILTER", 'VALUE="15"'), { VALUE: 15 });
});
test("undeclared search/TTL output controls and malformed new parameters are rejected before write", () => {
  for (const [id, p] of [
    ["TRACKER_ID", { ACTIVE_ID: 1, SEARCH: "GAZE" }],
    ["TRACKER_ID", { ACTIVE_ID: 0 }],
    ["TRACKER_ID", { ACTIVE_ID: 1.5 }],
    ["MARKER_PIX", { VALUE: 0, STATE: 1 }],
    ["AAC_FILTER", { VALUE: 1.5 }],
    ["AAC_FILTER", { VALUE: -1 }],
    ["USER_DATA", { VALUE: "x", DUR: 2 }],
    ["TRACKER_DISPLAY", { STATE: 1, TRAY: true }],
    ["TTL_OUTPUT", { VALUE: 1 }],
  ])
    assert.throws(() => encode("SET", id, p), code("input"));
});
test("UPDATE is typed and canonical received-order event data without invented gaze timestamps or physical identity", () => {
  const m = decode(bytes(fixture.update));
  assert.deepEqual(m.data, {
    ACTIVE_ID: 2,
    MAX_ID: 3,
    X: -1920,
    Y: 0,
    WIDTH: 1920,
    HEIGHT: 1080,
  });
  const batch = {
      source,
      message: m,
      receivedMessageIndex: 8,
      receivedTimeMs: 123,
      clock: "native-relative-and-cpu-ticks-not-utc",
    },
    result = gazepointEvents(batch);
  assert.equal(result.data.events[0].channel, 2);
  assert.equal(result.data.events[0].clock.kind, "sample");
  assert.equal(result.data.events[0].clock.index, 8);
  assert.equal(result.raw[0], batch);
  for (const s of [
    '<UPDATE ACTIVE_ID="1" MAX_ID="2" X="0" Y="0" WIDTH="1920" HEIGHT="1080">\r\n',
    '<UPDATE ACTIVE_ID="3" MAX_ID="2" X="0" Y="0" WIDTH="1920" HEIGHT="1080"/>\r\n',
    '<UPDATE ACTIVE_ID="1" MAX_ID="2" X="0" Y="0" WIDTH="0" HEIGHT="1080"/>\r\n',
  ])
    assert.throws(() => decode(bytes(s)), code("format"));
});
test("explicit common biometrics/extra fields are snapshotted, deduplicated and retain correlated raw records", async () => {
  const f = fake((s, push) => {
    const id = /ID="([^"]+)"/.exec(s)[1];
    push(
      `<ACK ID="${id}" STATE="1"/>\r\n` +
        (id === "ENABLE_SEND_DATA" ? fixture.record.repeat(3) : ""),
    );
  });
  const fields = [
      "PUPILMM",
      "DIAL",
      "HR_PULSE",
      "TTL",
      "PIX",
      "BLINK",
      "POG_AAC",
      "HR",
    ],
    def = gazepointDevice(["heartRate", "eda", "pupil"], {
      ...options(f),
      fields,
    });
  fields.fill("CURSOR");
  const api = createHealthApi({ body: def }).device("body");
  await api.start({});
  try {
    const hr = await api.getHeartRate();
    assert.equal(hr.status, "ok");
    assert.deepEqual(hr.data.heartRate, { HR: 53, HRV: 0, HRP: -32768 });
    assert.equal(hr.raw.message.data.DIAL, 0.625);
    const eda = await api.getEda();
    assert.deepEqual(eda.data.eda, { GSR: 67296, GSRV: 0 });
    const pupil = await api.getPupil();
    assert.equal(pupil.data.pupil.LPMM, 3.25);
    assert.equal(pupil.data.pupil.LPD, 14.5);
    assert.equal(
      f.writes.filter((s) => s.includes('ID="ENABLE_SEND_HR"')).length,
      1,
    );
    assert.ok(f.writes.some((s) => s.includes("ENABLE_SEND_PUPILMM")));
    assert.ok(!f.writes.some((s) => s.includes("ENABLE_SEND_CURSOR")));
    assert.ok(!api.capabilities().read.includes("hrv"));
    assert.ok(!api.capabilities().read.includes("ecg"));
    assert.ok(!api.capabilities().read.includes("ppg"));
  } finally {
    await api.disconnect();
  }
});
test("existing selected gaze/pupil setup does not silently enable newer fields or mutate filtering", async () => {
  const f = fake((s, push) =>
    push(`<ACK ID="${/ID="([^"]+)"/.exec(s)[1]}" STATE="1"/>\r\n`),
  );
  const eye = createHealthApi({
    e: gazepointDevice(["gaze", "pupil"], options(f)),
  }).device("e");
  await eye.start({});
  await eye.disconnect();
  for (const flag of [
    "POG_AAC",
    "PUPILMM",
    "BLINK",
    "DIAL",
    "GSR",
    "HR",
    "HR_PULSE",
    "TTL",
    "PIX",
  ])
    assert.ok(!f.writes.some((s) => s.includes(`ID="ENABLE_SEND_${flag}"`)));
  assert.ok(!f.writes.some((s) => s.includes("AAC_FILTER")));
});
test("optional active-tracker pin verifies a read-only handshake and prevents request retargeting", async () => {
  const f = fake((s, push) =>
    push('<ACK ID="TRACKER_ID" ACTIVE_ID="1" MAX_ID="2" SEARCH="NONE"/>\r\n'),
  );
  const c = await connectGazepoint({ ...options(f), expectedTrackerId: 1 });
  assert.deepEqual(f.writes, ['<GET ID="TRACKER_ID" />\r\n']);
  assert.throws(() => c.set("TRACKER_ID", { ACTIVE_ID: 2 }), code("ownership"));
  assert.equal(f.writes.length, 1);
  assert.equal(c.closed, false);
  await c.close();
});
for (const attrs of [
  'ACTIVE_ID="2" MAX_ID="2" SEARCH="NONE"',
  'ACTIVE_ID="1" MAX_ID="2" SEARCH="GAZE"',
])
  test(
    "mismatched/automatically switching pinned tracker refuses startup: " +
      attrs,
    async () => {
      const f = fake((s, push) => push(`<ACK ID="TRACKER_ID" ${attrs}/>\r\n`));
      await assert.rejects(
        connectGazepoint({ ...options(f), expectedTrackerId: 1 }),
        code("ownership"),
      );
      assert.equal(f.port.closed, true);
    },
  );
test("a mismatched UPDATE fences records and active commands before a pinned source can consume them", async () => {
  const f = fake((s, push) =>
    push('<ACK ID="TRACKER_ID" ACTIVE_ID="1" MAX_ID="2" SEARCH="NONE"/>\r\n'),
  );
  const c = await connectGazepoint({ ...options(f), expectedTrackerId: 1 });
  f.push(fixture.update + fixture.record);
  await assert.rejects(
    c.read(),
    (e) => code("ownership")(e) && e.reply.tag === "UPDATE",
  );
  assert.equal(c.closed, true);
  const g = fake((s, push) => {
    if (s.startsWith("<GET"))
      push('<ACK ID="TRACKER_ID" ACTIVE_ID="1" MAX_ID="2" SEARCH="NONE"/>\r\n');
    else push(fixture.update + '<ACK ID="ENABLE_SEND_HR" STATE="1"/>\r\n');
  });
  const d = await connectGazepoint({ ...options(g), expectedTrackerId: 1 });
  await assert.rejects(
    d.set("ENABLE_SEND_HR", { STATE: 1 }),
    code("ownership"),
  );
  assert.equal(d.closed, true);
});
test("unpinned UPDATE interleaved before ACK is delivered first, without an automatic tracker selection", async () => {
  const f = fake((s, push) =>
    push(
      fixture.update +
        '<ACK ID="ENABLE_SEND_HR" STATE="1"/>\r\n' +
        fixture.record,
    ),
  );
  const c = await connectGazepoint(options(f));
  await c.set("ENABLE_SEND_HR", { STATE: 1 });
  assert.equal((await c.read()).message.tag, "UPDATE");
  assert.equal((await c.read()).message.data.HR, 53);
  await c.close();
  assert.equal(f.writes.length, 1);
});
test("Buffer input and retained coalesced native chunks are owned snapshots, not mutable views", async () => {
  const raw = Buffer.from(fixture.record),
    m = decode(raw);
  raw.fill(0);
  assert.equal(text(m.raw), fixture.record);
  const packet = Buffer.from(fixture.record + fixture.record),
    f = fake();
  f.push(packet);
  const c = await connectGazepoint(options(f));
  const first = await c.read();
  packet.fill(0);
  const second = await c.read();
  assert.equal(first.message.data.HR, 53);
  assert.equal(second.message.data.HR, 53);
  await c.close();
});
