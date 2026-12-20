import test from "node:test";
import assert from "node:assert/strict";
import {
  connectPhilipsSignals,
  philipsSignalsDevice,
  philipsSignalProfiles,
  createPhilipsCard,
  connectPhilipsPrs1,
} from "../dist/files/philips-pap.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  prs1Source as source,
  joinPrs1 as join,
  prs1HeaderEdit as edit,
} from "./fixtures/philips-prs1.mjs";
import {
  signalVectors as vectors,
  signalBytes as bytes,
  signalMaximum,
} from "./fixtures/philips-signals.mjs";
const signal = () => new AbortController().signal;
const tick = () => new Promise((r) => setTimeout(r, 0));
const connection = (name = "dual3", more = {}) =>
  connectPhilipsSignals(
    vectors[name].mode,
    vectors[name].profile,
    undefined,
    { source, open: () => ({ input: bytes(name) }), ...more },
    signal(),
  );
async function first(name, more = {}) {
  const c = connection(name, more);
  try {
    await c.ready;
    return await c.read();
  } finally {
    await c.close();
  }
}
test("37 independent Python signal vectors retain all digital/scaled values,source,raw bytes,geometry and short-interval evidence", async () => {
  for (const [name, v] of Object.entries(vectors)) {
    const r = await first(name),
      s = r.signals,
      e = v.expected;
    assert.equal(s.profile, v.profile);
    assert.equal(s.format, v.mode);
    assert.deepEqual(r.chunk.raw, bytes(name));
    assert.equal(r.done, true);
    assert.equal(r.source.deviceId, source.deviceId);
    assert.equal(s.coverage.bytesPerInterval, e.bytesPerInterval);
    assert.equal(s.coverage.expectedPayloadBytes, e.expectedBytes);
    assert.equal(s.coverage.completeIntervals, e.complete);
    assert.equal(s.coverage.partialIntervalBytes, e.partial);
    assert.equal(s.coverage.whollyAbsentIntervals, e.absent);
    assert.equal(s.coverage.decodedArrayBytes, e.decodedBytes);
    assert.equal(s.coverage.nominalDurationSeconds, e.count * e.seconds);
    for (const expected of e.channels) {
      const actual = s.channels[expected.role];
      assert.deepEqual([...actual.digital], expected.digital, name);
      assert.deepEqual(
        [...actual.values].map((x) => (Number.isNaN(x) ? null : x)),
        expected.values,
        name,
      );
      assert.equal(actual.gain, expected.gain);
      assert.deepEqual(actual.present && [...actual.present], expected.present);
      assert.deepEqual(
        actual.outsideExpectedRange && [...actual.outsideExpectedRange],
        expected.outsideExpectedRange,
      );
      assert.equal(actual.layout.offsetInInterval, expected.offset);
      assert.equal(actual.timing.observedSamples, expected.digital.length);
      assert.equal(actual.timing.declaredSamples, e.count * expected.width);
      assert.equal(
        actual.timing.nominalSampleRateHz,
        expected.width / e.seconds,
      );
      assert.equal(actual.timing.originRawSeconds, v.timestampSeconds);
      assert.equal(actual.timing.verifiedElapsedSeconds, null);
    }
  }
});
test("all256 byte values use signed flow,unsigned pressure and the exact0.1/0.125 profile gains", async () => {
  assert.equal(Object.keys(philipsSignalProfiles).length, 12);
  for (const [name, p] of Object.entries(philipsSignalProfiles)) {
    const s = (await first(name + "Wave")).signals;
    assert.ok(s.channels.flow.digital instanceof Int8Array);
    assert.ok(s.channels.maskPressure.digital instanceof Uint8Array);
    assert.equal(s.channels.flow.digital[128], -128);
    assert.equal(s.channels.flow.digital[255], -1);
    assert.equal(s.channels.maskPressure.digital[255], 255);
    assert.equal(s.channels.maskPressure.values[255], 255 * p.pressureGain);
    assert.equal(s.channels.flow.unit, "L/min");
    assert.equal(s.channels.maskPressure.unit, "cmH2O");
  }
});
test("oximetry253 stays present,254/255 keep slots/bytes as missing,and101percent is retained with a separate range flag", async () => {
  const { pulse, oxygenSaturation: oxy } = (await first("oxy3")).signals
    .channels;
  assert.equal(pulse.values[1], 253);
  assert.equal(pulse.present[1], 1);
  assert.ok(Number.isNaN(pulse.values[2]));
  assert.ok(Number.isNaN(pulse.values[3]));
  assert.deepEqual([...pulse.digital], [0, 253, 254, 255, 128, 80]);
  assert.equal(pulse.unit, "bpm");
  assert.equal(oxy.unit, "%");
  assert.equal(oxy.values[2], 101);
  assert.equal(oxy.outsideExpectedRange[2], 1);
  assert.equal(oxy.present[2], 1);
  assert.equal(oxy.outsideExpectedRange[3], 0);
  assert.ok(Number.isNaN(oxy.values[3]));
});
test("short payloads retain channel-specific tails and declared cadence instead of spreading samples across declared duration", async () => {
  const r = await first("single2"),
    f = r.signals.channels.flow;
  assert.equal(r.signals.coverage.state, "short");
  assert.equal(f.digital.length, 8);
  assert.equal(f.timing.nominalSampleRateHz, 2.5);
  assert.equal(f.timing.nominalSecondsPerSample, 0.4);
  assert.equal(f.timing.verifiedElapsedSeconds, null);
  assert.equal(r.signals.channels.maskPressure, null);
  const o = await first("oxyShort2");
  assert.equal(o.signals.channels.pulse.digital.length, 3);
  assert.equal(o.signals.channels.oxygenSaturation.digital.length, 2);
  assert.equal(o.signals.coverage.partialIntervalBytes, 1);
  for (let tail = 0; tail < 7; tail++) {
    const s = (await first("tail" + tail)).signals;
    assert.equal(s.channels.flow.digital.length, 10 + Math.min(tail, 5));
    assert.equal(
      s.channels.maskPressure.digital.length,
      4 + Math.max(tail - 5, 0),
    );
    assert.equal(s.coverage.partialIntervalBytes, tail);
  }
});
test("common mode-specific getters return typed channel series and full native peer channels from one shared finite cursor", async () => {
  for (const [name, metric, role] of [
    ["dual3", "respiration", "flow"],
    ["dual3", "pressure", "maskPressure"],
    ["oxy3", "heartRate", "pulse"],
    ["oxy3", "oxygenSaturation", "oxygenSaturation"],
  ]) {
    let closes = 0;
    const v = vectors[name],
      d = createHealthApi({
        pap: philipsSignalsDevice(v.mode, v.profile, {
          source,
          open: () => ({
            input: bytes(name),
            close() {
              closes++;
            },
          }),
        }),
      }).device("pap");
    await d.start(undefined);
    const method = {
        respiration: "getRespiration",
        pressure: "getPressure",
        heartRate: "getHeartRate",
        oxygenSaturation: "getOxygenSaturation",
      }[metric],
      r = await d[method]();
    assert.equal(r.status, "ok");
    assert.equal(r.data[metric].role, role);
    assert.equal(r.raw.signals.channels[role], r.data[metric]);
    assert.deepEqual(r.raw.chunk.raw, bytes(name));
    assert.equal(d.api.stats().pulls, 1);
    assert.equal(closes, 0);
    await d.disconnect();
    assert.equal(closes, 1);
  }
});
test("one-channel pressure and an empty checked signal body are explicit null/empty arrays,never a fabricated zero measurement", async () => {
  const d = createHealthApi({
    pap: philipsSignalsDevice("waveform", "f0v2", {
      source,
      open: () => ({ input: bytes("single2") }),
    }),
  }).device("pap");
  await d.start(undefined);
  assert.equal((await d.getPressure()).data.pressure, null);
  await d.disconnect();
  const r = await first("empty3");
  assert.equal(r.signals.coverage.state, "short");
  assert.equal(r.signals.coverage.whollyAbsentIntervals, 2);
  assert.equal(r.signals.channels.flow.values.length, 0);
  assert.equal(r.signals.channels.maskPressure.values.length, 0);
});
test("setup checks only first header/layout;each demand reads one body,no background read or prefetch while held", async () => {
  const a = bytes("dual3"),
    input = join(a, a);
  let reads = [];
  const c = connection("dual3", {
    open: () => ({
      input: {
        size: input.length,
        read: async (at, n) => {
          reads.push([at, n]);
          return input.slice(at, at + n);
        },
      },
    }),
  });
  try {
    await c.ready;
    assert.equal(
      reads.reduce((n, [, s]) => n + s, 0),
      vectors.dual3.headerBytes,
    );
    assert.equal(c.metadata().verifiedChunks, 0);
    const r = await c.read();
    assert.equal(r.done, false);
    assert.equal(reads.at(-1)[0], vectors.dual3.headerBytes);
    const count = reads.length;
    await tick();
    assert.equal(reads.length, count);
    assert.equal((await c.read()).done, true);
    assert.equal(c.metadata().verifiedChunks, 2);
  } finally {
    await c.close();
  }
});
test("header/descriptor admission rejects unknown kind/order,width,trailer,count/cadence and envelope roles before reading payload", async () => {
  // V3 descriptor starts19,width bytes20..21,bits22,second starts23,trailer27.
  const input = bytes("dual3"),
    mutants = [
      [19, 7],
      [23, 0],
      [20, 0],
      [22, 16],
      [27, 1],
      [15, 0],
      [17, 0],
      [3, 0],
      [6, 2],
    ];
  for (const [at, value] of mutants) {
    let reads = 0,
      closes = 0;
    let edited = edit(input, at, value);
    if (at === 20) {
      edited = edit(edited, 21, 0);
    }
    if (at === 15) {
      edited = edit(edited, 16, 0);
    }
    const c = connectPhilipsSignals(
      "waveform",
      "f0v6",
      undefined,
      {
        source,
        open: () => ({
          input: {
            size: edited.length,
            read: async (at, n) => {
              reads += n;
              return edited.slice(at, at + n);
            },
          },
          close() {
            closes++;
          },
        }),
      },
      signal(),
    );
    await assert.rejects(c.ready);
    await c.close();
    assert.ok(reads <= vectors.dual3.headerBytes);
    assert.equal(closes, 1);
  }
});
test("oximetry requires exactly2 ordered one-byte channels and leaves unsupported original chunks available through the envelope API", async () => {
  const raw = edit(bytes("oxy3"), 20, 2);
  let c = connectPhilipsSignals(
    "oximetry",
    "f0v6",
    undefined,
    { source, open: () => ({ input: raw }) },
    signal(),
  );
  await assert.rejects(c.ready, { code: "unsupported" });
  await c.close();
  const original = connectPhilipsPrs1(
    undefined,
    { source, open: () => ({ input: raw }) },
    signal(),
  );
  try {
    await original.ready;
    assert.deepEqual((await original.read()).chunk.raw, raw);
  } finally {
    await original.close();
  }
});
test("payload counts beyond header declaration reject instead of hiding bytes or assigning an invented sample cadence", async () => {
  const raw = edit(bytes("dual3"), 15, 1);
  const c = connectPhilipsSignals(
    "waveform",
    "f0v6",
    undefined,
    { source, open: () => ({ input: raw }) },
    signal(),
  );
  await assert.rejects(c.ready, { code: "format" });
  await c.close();
});
test("sample/derived byte budgets reject at header setup before body allocation;physical u16 maximum stays bounded", async () => {
  for (const limits of [{ maxSamples: 13 }, { maxDecodedBytes: 125 }]) {
    let readBytes = 0;
    const input = bytes("dual3"),
      c = connection("dual3", {
        ...limits,
        open: () => ({
          input: {
            size: input.length,
            read: async (at, n) => {
              readBytes += n;
              return input.slice(at, at + n);
            },
          },
        }),
      });
    await assert.rejects(c.ready, { code: "capacity" });
    await c.close();
    assert.equal(readBytes, vectors.dual3.headerBytes);
  }
  const input = signalMaximum(),
    c = connectPhilipsSignals(
      "waveform",
      "f0v3",
      undefined,
      { source, open: () => ({ input }) },
      signal(),
    );
  try {
    await c.ready;
    const r = await c.read();
    assert.equal(r.chunk.raw.length, 65535);
    assert.equal(r.signals.coverage.decodedArrayBytes, 65506 * 9);
    assert.equal(r.signals.channels.flow.digital.length, 32753);
  } finally {
    await c.close();
  }
});
test("bad CRC never returns decoded samples;all peers remain rejected on the common handle", async () => {
  const input = bytes("oxy3");
  input[input.length - 1] ^= 1;
  let closes = 0;
  const d = createHealthApi({
    pap: philipsSignalsDevice("oximetry", "f0v6", {
      source,
      open: () => ({
        input,
        close() {
          closes++;
        },
      }),
    }),
  }).device("pap");
  await d.start(undefined);
  assert.notEqual((await d.getHeartRate()).status, "ok");
  await d.disconnect();
  assert.equal(closes, 1);
});
test("later chunks revalidate layout and profile without merging sessions,shifting timestamps or modifying prior evidence", async () => {
  const raw = bytes("dual3"),
    later = edit(raw, 22, 16),
    c = connection("dual3", { open: () => ({ input: join(raw, later) }) });
  try {
    await c.ready;
    const first = await c.read();
    assert.equal(first.done, false);
    await assert.rejects(c.read(), { code: "unsupported" });
    assert.equal(c.closed, true);
    assert.deepEqual(first.chunk.raw, raw);
  } finally {
    await c.close();
  }
});
test("session/timestamp changes survive separate chunks;common profile stream terminates at checked EOF without coalescing", async () => {
  let later = edit(bytes("dual3"), 7, 17);
  later = edit(later, 11, 18);
  const input = join(bytes("dual3"), later),
    d = createHealthApi({
      pap: philipsSignalsDevice("waveform", "f0v6", {
        source,
        open: () => ({ input }),
      }),
    }).device("pap");
  await d.start(undefined);
  let seen = [];
  for await (const r of d.stream("profile")) seen.push(r);
  assert.equal(seen.length, 2);
  assert.notEqual(
    seen[0].raw.chunk.header.sessionId,
    seen[1].raw.chunk.header.sessionId,
  );
  assert.notEqual(
    seen[0].data.profile.channels.flow.timing.originRawSeconds,
    seen[1].data.profile.channels.flow.timing.originRawSeconds,
  );
  assert.equal(d.api.stats().pulls, 2);
  await d.disconnect();
});
test("invalid/contradictory profiles,selectors and sample budgets reject before any host opener", () => {
  let opens = 0;
  const options = {
    source,
    open() {
      opens++;
      return { input: bytes("dual3") };
    },
  };
  for (const [k, p, more] of [
    ["other", "f0v6", {}],
    ["waveform", "unknown", {}],
    ["waveform", "toString", {}],
    ["waveform", "f0v6", { expected: { family: 5 } }],
    ["waveform", "f0v6", { expected: { extension: 6 } }],
    ["waveform", "f0v6", { expected: { headerType: 0 } }],
    ["waveform", "f0v6", { expected: { familyVersion: 3 } }],
    ["waveform", "f0v6", { expected: { extension: undefined } }],
    ["waveform", "f0v6", { maxSamples: 0 }],
    ["waveform", "f0v6", { maxDecodedBytes: 8388609 }],
  ]) {
    assert.throws(() => philipsSignalsDevice(k, p, { ...options, ...more }), {
      code: "input",
    });
    assert.throws(
      () =>
        connectPhilipsSignals(
          k,
          p,
          undefined,
          { ...options, ...more },
          signal(),
        ),
      { code: "input" },
    );
  }
  assert.equal(opens, 0);
});
test("card signal methods use pinned file/profile/extension,canonical leases,and never read peer properties files", async () => {
  const input = bytes("dual3"),
    path = "P-SERIES/A/P0/00000010.005";
  let opens = 0,
    closes = 0;
  const card = createPhilipsCard(
    [
      {
        path,
        size: input.length,
        open: () => {
          opens++;
          return {
            input,
            close() {
              closes++;
            },
          };
        },
      },
      {
        path: "P-SERIES/A/PROP.TXT",
        size: 7,
        open: () => {
          throw new Error("unselected properties");
        },
      },
    ],
    { source },
  );
  const d = createHealthApi({
    pap: card.signalsDevice(path, "waveform", "f0v6", {
      expected: { fileVersion: 3 },
    }),
  }).device("pap");
  await d.start(undefined);
  await assert.rejects(card.inspect(path));
  assert.equal(opens, 1);
  const r = await d.getProfile();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.source.deviceId, source.deviceId);
  assert.equal(
    r.raw.source.connectionId,
    JSON.stringify([source.connectionId, path]),
  );
  await d.disconnect();
  assert.equal(closes, 1);
  await card.inspect(path);
  assert.equal(opens, 2);
  assert.throws(() => card.signalsDevice(path, "oximetry", "f0v6"), {
    code: "input",
  });
});
test("native demand is exclusive across metrics and abort cannot return a late decoded signal batch", async () => {
  const input = bytes("dual3");
  let deliver,
    closes = 0;
  const ac = new AbortController();
  const c = connectPhilipsSignals(
    "waveform",
    "f0v6",
    undefined,
    {
      source,
      open: () => ({
        input: {
          size: input.length,
          read: (at, n) =>
            at >= vectors.dual3.headerBytes
              ? new Promise((r) => (deliver = () => r(input.slice(at, at + n))))
              : Promise.resolve(input.slice(at, at + n)),
        },
        close() {
          closes++;
        },
      }),
    },
    ac.signal,
  );
  await c.ready;
  const pending = c.read();
  await tick();
  await assert.rejects(c.read(), { code: "busy" });
  ac.abort();
  await assert.rejects(pending);
  deliver();
  await tick();
  await c.close();
  assert.equal(closes, 1);
});
test("forced signal cleanup stays visible and card path remains quarantined", async () => {
  const input = bytes("dual3"),
    path = "P0/00000010.005",
    card = createPhilipsCard(
      [
        {
          path,
          size: input.length,
          open: () => ({ input, close: () => ({ forced: true }) }),
        },
      ],
      { source },
    );
  const d = createHealthApi({
    pap: card.signalsDevice(path, "waveform", "f0v6"),
  }).device("pap");
  await d.start(undefined);
  assert.equal((await d.getRespiration()).status, "ok");
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, true);
  await assert.rejects(card.inspect(path));
});
test("pre-abort opens nothing;deadline with a late opener cleans up once without publishing signals", async () => {
  const ac = new AbortController();
  ac.abort();
  let opens = 0,
    deliver,
    closes = 0;
  assert.throws(
    () =>
      connectPhilipsSignals(
        "waveform",
        "f0v6",
        undefined,
        {
          source,
          open() {
            opens++;
            return { input: bytes("dual3") };
          },
        },
        ac.signal,
      ),
    { code: "aborted" },
  );
  assert.equal(opens, 0);
  const c = connection("dual3", {
    timeoutMs: 10,
    closeTimeoutMs: 10,
    open: () => new Promise((r) => (deliver = r)),
  });
  await assert.rejects(c.ready, { code: "deadline" });
  const pendingClose = c.close();
  deliver({
    input: bytes("dual3"),
    close() {
      closes++;
    },
  });
  assert.equal((await pendingClose).forced, false);
  assert.equal(closes, 1);
  assert.throws(() => c.metadata(), { code: "closed" });
  await assert.rejects(c.read(), { code: "closed" });
});
test("early common signal iterator return releases the lease without prefetch and another metric continues with the next chunk", async () => {
  const a = bytes("dual3"),
    input = join(a, a);
  let bodyReads = 0;
  const d = createHealthApi({
    pap: philipsSignalsDevice("waveform", "f0v6", {
      source,
      open: () => ({
        input: {
          size: input.length,
          read: async (at, n) => {
            if (
              at === vectors.dual3.headerBytes ||
              at === a.length + vectors.dual3.headerBytes
            )
              bodyReads++;
            return input.slice(at, at + n);
          },
        },
      }),
    }),
  }).device("pap");
  await d.start(undefined);
  const iterator = d.stream("respiration");
  const first = await iterator.next();
  assert.equal(first.done, false);
  assert.equal(first.value.raw.chunk.index, 0);
  await iterator.return();
  await tick();
  assert.equal(bodyReads, 1);
  const next = await d.getPressure();
  assert.equal(next.status, "ok");
  assert.equal(next.raw.chunk.index, 1);
  assert.equal(next.raw.done, true);
  assert.equal(bodyReads, 2);
  await d.disconnect();
});
