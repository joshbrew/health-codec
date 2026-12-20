import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  openNeuroelectricsNedf,
  readNeuroelectricsNedfHeader,
  neuroelectricsNedfDevice,
  neuroelectricsNedfEvents,
} from "../dist/files/neuroelectrics-nedf.js";
import { HealthImportError } from "../dist/files/binary.js";
import { fixture, source } from "./fixtures/neuroelectrics-nedf.mjs";
test("typed native filter/loss/unit declarations and trigger descriptions preserve their lexical meaning", async () => {
  const f = fixture({
      transformXml: (s) =>
        s
          .replace(
            "</EEGSettings>",
            "<NumberOfPacketsLost>5 (0.1%)</NumberOfPacketsLost><EEGRecordingDuration>1.2 s</EEGRecordingDuration></EEGSettings>",
          )
          .replace(
            "</NEDF>",
            "<TriggerInformation><Trigger17>label &amp; text</Trigger17><Unknown>keep</Unknown></TriggerInformation></NEDF>",
          ),
    }),
    file = await openNeuroelectricsNedf(f.bytes);
  assert.equal(file.header.eegUnit, "nV");
  assert.equal(file.header.filters.line, "OFF");
  assert.equal(file.header.packetLoss, "5 (0.1%)");
  assert.equal(file.header.recordingDuration, "1.2 s");
  assert.deepEqual(file.header.triggerLabels, [
    { code: 17, label: "label & text" },
  ]);
});
test("fresh immutable-memory openers may replay after disconnect while clock IDs distinguish device identity", async () => {
  const f = fixture(),
    a = board(f),
    b = board(f, { source: { ...source, deviceId: "other" } });
  await a.d.start({});
  const first = await a.d.getEeg();
  await a.d.disconnect();
  await a.d.start({});
  assert.equal((await a.d.getEeg()).data.eeg.firstSample, 0);
  await a.d.disconnect();
  assert.equal(a.closes(), 2);
  await b.d.start({});
  assert.notEqual((await b.d.getEeg()).raw.clockId, first.raw.clockId);
  await b.d.disconnect();
});
test(
  "deadline and unconfirmed cleanup stay distinct;late ignored I/O cannot publish or trigger duplicate closes",
  { timeout: 3000 },
  async () => {
    const f = fixture();
    let release,
      closes = 0;
    const d = board(f, {
      timeoutMs: 30,
      closeTimeoutMs: 10,
      open: () => ({
        input: {
          size: f.bytes.length,
          async read(offset, length) {
            if (!offset) return f.bytes.slice(0, length);
            await new Promise((resolve) => (release = resolve));
            return f.bytes.slice(offset, offset + length);
          },
        },
        close() {
          closes++;
          return { forced: false };
        },
      }),
    }).d;
    await d.start({});
    const c = d.api.connection();
    await assert.rejects(c.read(), (e) => e.code === "deadline");
    assert.equal((await c.close()).forced, true);
    release();
    await new Promise((resolve) => setTimeout(resolve, 5));
    assert.equal(closes, 1);
    await assert.rejects(c.read());
    await d.disconnect();
  },
);
const collect = async (iterable) => {
  const out = [];
  for await (const b of iterable) out.push(b);
  return out;
};
test("NEDF1.4 preserves signed24 extrema,original raw bytes,unsigned marker words,signed16 motion and both stimulation records", async () => {
  const f = fixture(),
    file = await openNeuroelectricsNedf(f.bytes, { batchSamples: 5 }),
    blocks = await collect(file.blocks());
  assert.deepEqual(
    blocks.map((b) => b.sampleCount),
    [5, 5, 2],
  );
  for (let c = 0; c < f.channels; c++) {
    assert.deepEqual(
      blocks.flatMap((b) => [...b.eeg[c].values]),
      f.eeg[c],
    );
    assert.deepEqual(
      blocks.flatMap((b) => [...b.stimulation.channels[c].values]),
      f.stim[c],
    );
  }
  for (let c = 0; c < 3; c++)
    assert.deepEqual(
      blocks.flatMap((b) => [...b.accelerometer.channels[c].values]),
      f.acc[c],
    );
  assert.deepEqual(
    blocks.flatMap((b) => [...b.markers]),
    f.markers,
  );
  assert.deepEqual(
    blocks.map((b) => b.accelerometer.firstEegSample),
    [0, 5, 10],
  );
  const body = new Uint8Array(f.bytes.length - 10240);
  let at = 0;
  for (const b of blocks) {
    body.set(b.bytes, at);
    at += b.bytes.length;
  }
  assert.deepEqual(body, f.bytes.subarray(10240));
  assert.equal(file.header.startTimestampMs, 1724760000000n);
  assert.equal(file.header.sampleRateHz, 500);
  assert.equal(file.header.deviceClass, "STARSTIM");
});
test("flat1.2 and all1.4 motion/stimulation layouts retain their exact data without inferred tracks", async () => {
  for (const options of [
    { version: "1.2" },
    ...[false, true].flatMap((motion) =>
      [false, true].map((stimulation) => ({ motion, stimulation })),
    ),
  ]) {
    const f = fixture({ ...options, samples: 7 }),
      file = await openNeuroelectricsNedf(new Blob([f.bytes]), {
        batchSamples: 5,
      }),
      blocks = await collect(file.blocks());
    assert.deepEqual(
      blocks.flatMap((b) => [...b.eeg[0].values]),
      f.eeg[0],
    );
    assert.equal(!!blocks[0].accelerometer, f.motion);
    assert.equal(!!blocks[0].stimulation, f.stimulation);
    if (f.version === "1.2") assert.equal(file.header.startTimestampMs, -1n);
  }
});
test("header bytes/padding,XML,ordered duplicate unknown leaves and native lexical metadata remain accessible", async () => {
  const f = fixture(),
    file = await openNeuroelectricsNedf(f.bytes),
    first = file.headerBytes();
  assert.deepEqual(first, f.header);
  first.fill(0);
  assert.deepEqual(file.headerBytes(), f.header);
  assert.equal(file.header.xml, f.xml);
  assert.ok(file.header.xml.includes('source="original"'));
  assert.deepEqual(
    file.header.fields
      .filter((v) => v.path === "Custom/Note")
      .map((v) => v.value),
    ["keep & decode", "second"],
  );
  assert.equal(
    file.header.fields.find((v) =>
      v.path.endsWith("StartDate_firstEEGTimestamp"),
    ).value,
    "001724760000000",
  );
  assert.deepEqual(
    file.header.eegChannels.map((c) => c.label),
    f.labels,
  );
});
test("unsupported versions,rates,modes,additional channels and conflicting native declarations fail before body reads", async () => {
  const replacements = [
    ["<NEDFversion>1.4", "<NEDFversion>1.3"],
    ["<EEGSamplingRate>500", "<EEGSamplingRate>1000"],
    ["<AdditionalChannelStatus>OFF", "<AdditionalChannelStatus>ON"],
    [
      "<TotalNumberOfChannels>3</TotalNumberOfChannels><NumberOfRecordsOfStimulation>",
      "<TotalNumberOfChannels>2</TotalNumberOfChannels><NumberOfRecordsOfStimulation>",
    ],
    [
      "<NumberOfChannelsOfAccelerometer>3",
      "<NumberOfChannelsOfAccelerometer>2",
    ],
  ];
  for (const [from, to] of replacements) {
    const f = fixture({ transformXml: (s) => s.replace(from, to) });
    let bodyReads = 0;
    await assert.rejects(
      openNeuroelectricsNedf({
        size: f.bytes.length,
        async read(offset, length) {
          if (offset) bodyReads++;
          return f.bytes.slice(offset, offset + length);
        },
      }),
    );
    assert.equal(bodyReads, 0);
  }
});
test("known duplicate scalars,missing/duplicate montage indices,malformed UTF8,entity XML and embedded NUL data reject", async () => {
  for (const transformXml of [
    (s) =>
      s.replace(
        "<NEDFversion>1.4</NEDFversion>",
        "<NEDFversion>1.4</NEDFversion><NEDFversion>1.4</NEDFversion>",
      ),
    (s) => s.replace("<Channel1>", "<Channel2>"),
    (s) => s.replace("<NumberOfRecordsOfEEG>12", "<NumberOfRecordsOfEEG>1e2"),
    (s) => '<!DOCTYPE NEDF [<!ENTITY x "private">]>' + s,
  ])
    await assert.rejects(
      openNeuroelectricsNedf(fixture({ transformXml }).bytes),
    );
  const f = fixture();
  f.bytes[0] = 255;
  await assert.rejects(openNeuroelectricsNedf(f.bytes));
  const g = fixture();
  g.bytes[20] = 0;
  await assert.rejects(openNeuroelectricsNedf(g.bytes));
  const padded = fixture(); padded.bytes[padded.xml.length + 4] = 250;
  assert.equal((await openNeuroelectricsNedf(padded.bytes)).headerBytes()[padded.xml.length + 4], 250);
});
test("complete declared file size distinguishes truncation,trailing bytes and empty recordings", async () => {
  const f = fixture();
  for (const bytes of [f.bytes.slice(0, -1), f.bytes.slice(0, 99)])
    await assert.rejects(
      openNeuroelectricsNedf(bytes),
      (e) => e.code === "truncated",
    );
  const extra = new Uint8Array(f.bytes.length + 1);
  extra.set(f.bytes);
  await assert.rejects(
    openNeuroelectricsNedf(extra),
    (e) => e.code === "format",
  );
  const zero = await openNeuroelectricsNedf(fixture({ samples: 0 }).bytes);
  assert.equal((await collect(zero.blocks())).length, 0);
});
test("source,memory,sample and block budgets reject before oversized allocation or body access", async () => {
  const f = fixture();
  await assert.rejects(
    openNeuroelectricsNedf(f.bytes, { maxSamples: 1 }),
    (e) => e.code === "capacity",
  );
  await assert.rejects(
    openNeuroelectricsNedf(f.bytes, { maxFileBytes: 10240 }),
    (e) => e.code === "capacity",
  );
  await assert.rejects(
    openNeuroelectricsNedf(
      new Uint8Array(new ArrayBuffer(100000), 0, f.bytes.length),
      { maxMemoryBytes: 10240 },
    ),
    (e) => e.code === "capacity",
  );
  await assert.rejects(
    openNeuroelectricsNedf(fixture({ samples: 1000, channels: 256 }).bytes, {
      maxBlockBytes: 10240,
    }),
    (e) => e.code === "capacity",
  );
  await assert.rejects(
    openNeuroelectricsNedf(f.bytes, { batchSamples: 7 }),
    (e) => e.code === "input",
  );
});
test("range reads stay lazy,bounded,owned and independent of caller buffer reuse", async () => {
  const f = fixture(),
    reads = [],
    file = await openNeuroelectricsNedf(
      {
        size: f.bytes.length,
        async read(offset, length) {
          reads.push([offset, length]);
          return f.bytes.subarray(offset, offset + length);
        },
      },
      { batchSamples: 5 },
    );
  assert.deepEqual(reads, [[0, 10240]]);
  const iterator = file.blocks(),
    first = (await iterator.next()).value;
  assert.equal(reads.length, 2);
  const remembered = first.eeg[0].values[0];
  f.bytes.fill(0, 10240);
  assert.equal(first.eeg[0].values[0], remembered);
  assert.notEqual(first.bytes[0], f.bytes[10240]);
  await iterator.return();
  assert.equal(reads.length, 2);
});
test("in-memory input is snapshotted once and source changes or short reads fail before publication", async () => {
  const f = fixture(),
    file = await openNeuroelectricsNedf(f.bytes);
  f.bytes.fill(0);
  assert.equal((await collect(file.blocks()))[0].eeg[0].values[0], -8388608);
  const g = fixture(),
    s = {
      size: g.bytes.length,
      async read(offset, length) {
        return g.bytes.slice(offset, offset + length - Number(offset > 0));
      },
    };
  const parsed = await openNeuroelectricsNedf(s);
  await assert.rejects(collect(parsed.blocks()), (e) => e.code === "truncated");
  const h = fixture(),
    changing = {
      size: h.bytes.length,
      async read(offset, length) {
        if (offset) this.size++;
        return h.bytes.slice(offset, offset + length);
      },
    };
  const p = await openNeuroelectricsNedf(changing);
  await assert.rejects(collect(p.blocks()), (e) => e.code === "format");
});
function board(f, extra = {}) {
  let closes = 0;
  const d = createHealthApi({
    board: neuroelectricsNedfDevice({
      source,
      open: async () => ({
        input: f.bytes,
        close: async () => {
          closes++;
        },
      }),
      parser: { batchSamples: 5 },
      ...extra,
    }),
  }).device("board");
  return { d, closes: () => closes };
}
test("common EEG/events/motion share one finite cursor,raw rows and explicit added physical projection", async () => {
  const f = fixture(),
    { d, closes } = board(f, {
      accelerometer: true,
      calibration: { unit: "uV", scale: 0.5, offset: 2 },
    });
  await d.start({});
  const r = await d.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.eeg.channels[0].values, r.raw.block.eeg[0].values);
  assert.equal(r.data.eeg.unit, "adc-count");
  assert.equal(r.data.eeg.physical.channels[0].values[0], -4194302);
  assert.deepEqual(
    neuroelectricsNedfEvents(r.raw).map((e) => e.code.value),
    f.markers.slice(0, 5).filter(Boolean),
  );
  assert.equal(r.raw.header.startTimestampMs, 1724760000000n);
  assert.equal(r.raw.clock, "recording-sample-index-header-start-not-expanded");
  const events = await d.getEvents();
  assert.equal(events.raw.block.firstSample, 5);
  assert.equal(events.data.events[0].clock.kind, "sample");
  const motion = await d.getAccelerometer();
  assert.equal(motion.raw.block.firstSample, 10);
  assert.equal(motion.data.accelerometer.channels[0].values.length, 1);
  assert.equal(motion.raw.done, true);
  assert.deepEqual(d.api.connection().headerBytes(), f.header);
  await d.disconnect();
  assert.equal(closes(), 1);
});
test("finite streams stop at checked EOF without an extra read or implicit replay", async () => {
  const f = fixture(),
    { d } = board(f);
  await d.start({});
  let n = 0;
  for await (const r of d.stream("eeg")) {
    assert.equal(r.status, "ok");
    n += r.raw.block.sampleCount;
  }
  assert.equal(n, f.samples);
  assert.equal((await d.getEeg()).status, "source-error");
  await d.disconnect();
});
test("motion/layout pins fail readiness cleanly,and event caps/calibration errors do not silently drop values", async () => {
  for (const extra of [
    { accelerometer: true },
    { expected: { eegLabels: ["wrong"] } },
  ]) {
    const { d, closes } = board(fixture({ motion: false }), extra);
    await assert.rejects(d.start({}));
    assert.equal(closes(), 1);
  }
  const { d } = board(fixture(), { maxEvents: 1 });
  await d.start({});
  assert.equal((await d.getEvents()).status, "source-error");
  await d.disconnect();
  assert.throws(() =>
    board(fixture(), { calibration: { unit: "uV", scale: NaN, offset: 0 } }),
  );
});
test(
  "late opener cancellation closes once and independent open/read abort signals interrupt pending I/O",
  { timeout: 3000 },
  async () => {
    const f = fixture();
    let release,
      closes = 0;
    const ctl = new AbortController(),
      d = createHealthApi({
        board: neuroelectricsNedfDevice({
          source,
          open: () =>
            new Promise((resolve) => {
              release = () =>
                resolve({
                  input: f.bytes,
                  close: () => {
                    closes++;
                  },
                });
            }),
        }),
      }).device("board");
    const starting = d.start({ signal: ctl.signal });
    await new Promise((resolve) => setTimeout(resolve, 0));
    ctl.abort();
    release();
    await assert.rejects(starting);
    await d.disconnect();
    assert.equal(closes, 1);
    const opened = new AbortController(),
      reading = new AbortController();
    let entered;
    const pendingRead = new Promise((resolve) => (entered = resolve)),
      file = await openNeuroelectricsNedf(
        {
          size: f.bytes.length,
          async read(offset, length, signal) {
            if (!offset) return f.bytes.slice(0, length);
            entered();
            return new Promise((_, reject) =>
              signal.addEventListener(
                "abort",
                () => reject(new HealthImportError("aborted")),
                { once: true },
              ),
            );
          },
        },
        { signal: opened.signal },
      );
    const pending = collect(file.blocks({ signal: reading.signal }));
    await pendingRead;
    opened.abort();
    await assert.rejects(pending, (e) => e.code === "aborted");
  },
);
test("source ownership,busy reads and close receipts use the canonical file owner", async () => {
  const f = fixture();
  let unblock,
    closes = 0;
  const owned = {
    input: {
      size: f.bytes.length,
      async read(offset, length) {
        if (!offset) return f.bytes.slice(0, length);
        await new Promise((resolve) => (unblock = resolve));
        return f.bytes.slice(offset, offset + length);
      },
    },
    close() {
      closes++;
      return { forced: false };
    },
  };
  const first = board(f, { open: () => owned }).d,
    other = board(f, { open: () => owned }).d;
  await first.start({});
  await assert.rejects(other.start({}));
  assert.equal(closes, 0);
  const c = first.api.connection(),
    pending = c.read();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await assert.rejects(c.read(), (e) => e.code === "busy");
  unblock();
  await pending;
  await first.disconnect();
  assert.equal(closes, 1);
  assert.equal(first.api.lastCloseResult.forced, false);
});
test("large native blocks yield to cancellation without a background decoder or per-sample messages", async () => {
  const f = fixture({ samples: 50000, channels: 8, stimulation: false }),
    ctl = new AbortController(),
    file = await openNeuroelectricsNedf(f.bytes, {
      batchSamples: 50000,
      signal: ctl.signal,
    });
  const result = collect(file.blocks());
  setTimeout(() => ctl.abort(), 0);
  await assert.rejects(result, (e) => e.code === "aborted");
});
