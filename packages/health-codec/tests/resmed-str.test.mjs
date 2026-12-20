import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHealthApi } from "../dist/api/index.js";
import {
  connectResmedStr,
  resmedStrDevice,
  resmedStrProfiles,
  createResmedCard,
} from "../dist/files/resmed.js";
import { binaryFile } from "../dist/files/binary.js";
import { strFixture, strSource as source } from "./fixtures/resmed-str.mjs";
const options = (input, more = {}) => ({
  source,
  open: () => ({ input }),
  ...more,
});
const connect = (input, more = {}) =>
  connectResmedStr(
    undefined,
    options(input, more),
    new AbortController().signal,
  );
const device = (input, more = {}) =>
  createHealthApi({ pap: resmedStrDevice(options(input, more)) }).device("pap");
test("selected STR roles/labels are immutable, unambiguous within the registry and limited to EDF labels", () => {
  assert.deepEqual(Object.keys(resmedStrProfiles), [
    "mask",
    "respiration",
    "pressure",
    "settings",
  ]);
  const labels = [];
  for (const g of Object.values(resmedStrProfiles)) {
    assert.ok(Object.isFrozen(g));
    for (const a of Object.values(g)) {
      assert.ok(Object.isFrozen(a));
      labels.push(...a);
    }
  }
  assert.equal(labels.length, 157);
  assert.equal(new Set(labels).size, labels.length);
  assert.ok(labels.every((s) => s.length <= 16 && /^[\x20-\x7e]+$/.test(s)));
});
test("every exact selected label resolves to its documented group/role, including coexisting aliases", async () => {
  const signals = Object.values(resmedStrProfiles).flatMap((g) =>
      Object.values(g).flatMap((a) =>
        a.map((label) => ({ label, records: [[0]] })),
      ),
    ),
    c = connect(strFixture(signals));
  await c.ready;
  try {
    const r = await c.read();
    for (const [group, g] of Object.entries(resmedStrProfiles))
      for (const [role, labels] of Object.entries(g)) {
        const fields =
          group === "mask"
            ? r.data.mask.fields
            : group === "settings"
              ? r.data.settings
              : r.data.summary[group];
        assert.deepEqual(
          fields[role].map((v) => v.signal.label),
          labels,
        );
      }
    assert.equal(r.data.unmapped.length, 0);
    assert.equal(r.done, true);
    assert.equal(r.data.mask.alignment, "ambiguous");
  } finally {
    await c.close();
  }
});
test("mask sentinels,zero/out-of-day counts,duplicate PS,unknown bytes and original mode code survive unchanged", async () => {
  const c = connect(strFixture());
  await c.ready;
  try {
    const r = await c.read(),
      d = r.data;
    assert.equal(d.representation, "vendor-record-summary-not-waveform");
    assert.deepEqual([...d.mask.fields.on[0].digital], [-1, 0, 1441]);
    assert.deepEqual([...d.mask.fields.off[0].digital], [0, 1440, -1]);
    assert.equal(d.mask.alignment, "aligned");
    assert.deepEqual(
      d.settings.maximumPressureSupport.map((s) => s.digital[0]),
      [7, 9],
    );
    assert.deepEqual(
      d.settings.maximumPressureSupport.map((s) => s.labelOccurrence),
      [0, 1],
    );
    assert.equal(d.settings.mode[0].physical[0], 11);
    assert.equal(d.unmapped[0].signal.label, "Unknown");
    assert.deepEqual([...d.unmapped[0].digital], [-32768, 0]);
    assert.strictEqual(d.unmapped[0].raw, r.raw.record.signals[8].raw);
    assert.strictEqual(
      d.settings.mode[0].digital,
      r.raw.record.signals[3].digital,
    );
    assert.equal(d.settings.mask, undefined);
    assert.equal(r.source.deviceId, "host-selected-pap");
    assert.equal(r.raw.header.recording, "synthetic STR;no vendor capture");
  } finally {
    assert.deepEqual(await c.close(), { forced: false });
  }
});
test("complete affine calibration preserves native leak units and offset without L/min multiplication", async () => {
  const c = connect(strFixture());
  await c.ready;
  try {
    const r = await c.read(),
      leak = r.data.summary.respiration.leakMedian[0];
    assert.equal(leak.digital[0], 0);
    assert.equal(leak.physical[0], 60);
    assert.equal(leak.signal.unit, "L/s");
    assert.equal(leak.signal.physicalMin, 10);
    assert.equal(leak.signal.prefilter, "native filter text");
    assert.strictEqual(leak.physical, r.raw.record.signals[4].physical);
  } finally {
    await c.close();
  }
});
test("physical:false retains raw counts without allocating derived physical arrays", async () => {
  const c = connect(strFixture(), { physical: false });
  await c.ready;
  try {
    const r = await c.read();
    assert.equal(r.data.summary.respiration.leakMedian[0].physical, undefined);
    assert.equal(r.raw.record.signals[4].physical, undefined);
  } finally {
    await c.close();
  }
});
test("reported indices,unequal summary arrays,ramp sentinels and EPR flags remain independent native fields", async () => {
  const c = connect(
    strFixture([
      {
        label: "AHI",
        unit: "native",
        digitalMin: 0,
        digitalMax: 100,
        physicalMin: 5,
        physicalMax: 15,
        records: [[10, 20]],
      },
      { label: "TidVol.95", unit: "L", records: [[1]] },
      { label: "S.RampTime", records: [[-1]] },
      { label: "S.EPR.EPREnable", records: [[0]] },
      { label: "S.EPR.Level", records: [[3]] },
      { label: "S.S.EasyBreathe", records: [[2]] },
    ]),
  );
  await c.ready;
  try {
    const r = await c.read();
    assert.deepEqual(
      [...r.data.summary.respiration.reportedAHI[0].physical],
      [6, 7],
    );
    assert.equal(
      r.data.summary.respiration.reportedAHI[0].signal.unit,
      "native",
    );
    assert.equal(r.data.summary.respiration.tidalVolume95[0].physical[0], 1);
    assert.equal(r.data.summary.respiration.tidalVolume95[0].signal.unit, "L");
    assert.equal(r.data.settings.rampTime[0].digital[0], -1);
    assert.equal(r.data.settings.eprEnabled[0].physical[0], 0);
    assert.equal(r.data.settings.eprLevel[0].physical[0], 3);
    assert.equal(r.data.settings.sTimingEasyBreathe[0].physical[0], 2);
    assert.equal(r.data.summary.respiration.reportedAI, undefined);
  } finally {
    await c.close();
  }
});
test("calendar/record durations remain native, with no day,century,noon or timezone synthesis", async () => {
  const c = connect(
    strFixture(undefined, { startDate: "29.02.00", duration: 2 }),
  );
  await c.ready;
  try {
    await c.read();
    const r = await c.read();
    assert.deepEqual(r.data.clock, {
      startDate: "29.02.00",
      startTime: "10.22.33",
      recordDurationSeconds: 2,
      onsetSeconds: 2,
      onsetSource: "nominal",
      basis: "edf-local-calendar-and-recording-relative-seconds",
    });
    assert.equal(
      r.data.mask.onOffReference,
      "raw-counts-referenced-to-unresolved-device-local-noon",
    );
    assert.equal(r.data.clock.date, undefined);
    assert.equal(r.data.clock.utc, undefined);
  } finally {
    await c.close();
  }
});
for (const [name, signals, expected] of [
  ["missing", [{ label: "Mode", records: [[0]] }], "missing"],
  [
    "ambiguous",
    [
      { label: "Mask On", records: [[0]] },
      { label: "MaskOn", records: [[1]] },
      { label: "Mask Off", records: [[2]] },
    ],
    "ambiguous",
  ],
  [
    "mismatched",
    [
      { label: "Mask On", records: [[0, 1]] },
      { label: "Mask Off", records: [[2]] },
    ],
    "different-sample-count",
  ],
])
  test(
    "mask alignment reports " +
      name +
      " without pairing,discarding or repairing samples",
    async () => {
      const c = connect(strFixture(signals));
      await c.ready;
      try {
        assert.equal((await c.read()).data.mask.alignment, expected);
      } finally {
        await c.close();
      }
    },
  );
test("unknown and case-mismatched labels are preserved,not guessed; schema copies cannot alter projection", async () => {
  const c = connect(
    strFixture([
      { label: "mode", records: [[1]] },
      { label: "mode", records: [[2]] },
      { label: "Mode", records: [[3]] },
    ]),
  );
  await c.ready;
  try {
    const s = c.schema();
    assert.deepEqual(s.unrecognized, [0, 1]);
    assert.deepEqual(s.duplicateLabels, [
      { label: "mode", signalIndices: [0, 1] },
    ]);
    s.groups.settings.mode[0] = 0;
    s.unrecognized.length = 0;
    const h = c.metadata();
    h.signals[2].label = "mode";
    const r = await c.read();
    assert.equal(r.data.settings.mode[0].digital[0], 3);
    assert.equal(r.data.unmapped.length, 2);
    assert.equal(r.data.unmapped[1].labelOccurrence, 1);
  } finally {
    await c.close();
  }
});
test("native EDF+ annotation text/duration and relative discontinuity remain in the full raw record", async () => {
  const bytes = new Uint8Array(
      readFileSync(new URL("./fixtures/reference-plus.edf", import.meta.url)),
    ),
    c = connect(bytes);
  await c.ready;
  try {
    const r = await c.read();
    assert.equal(r.raw.header.continuity, "discontinuous");
    assert.equal(r.data.clock.onsetSource, "annotation");
    assert.equal(r.data.clock.onsetSeconds, 0.125);
    assert.equal(r.raw.record.signals[1].annotations[1].durationSeconds, 1.5);
    assert.strictEqual(r.data.unmapped[1].raw, r.raw.record.signals[1].raw);
  } finally {
    await c.close();
  }
});
test("common profile contains one complete record; generic getters share the cursor and expose no sleep/control aliases", async () => {
  let closes = 0;
  const d = device(strFixture(), {
    open: () => ({
      input: strFixture(),
      close: () => {
        closes++;
      },
    }),
  });
  await d.start(undefined);
  try {
    const p = await d.getProfile();
    assert.equal(p.status, "ok");
    assert.equal(p.data.profile.settings.mode[0].digital[0], 11);
    assert.equal(
      p.data.profile.summary.pressure.maskPressure95[0].signal.unit,
      "cmH2O",
    );
    const r = await d.getRespiration();
    assert.equal(r.status, "ok");
    assert.equal(r.data.respiration.recordIndex, 1);
    assert.equal(r.data.respiration.fields.leakMedian[0].physical[0], 70);
    assert.equal(r.raw.done, true);
    assert.equal(r.raw.raw.record.index, 1);
    assert.equal((await d.getSleep()).status, "unsupported");
    assert.equal(d.specific, undefined);
    assert.equal(
      d.api.connection().schema().groups.settings.maximumPressureSupport.length,
      2,
    );
  } finally {
    await d.disconnect();
  }
  assert.equal(closes, 1);
});
test("getPressure returns reported statistics rather than pressure settings or waveform channels", async () => {
  const d = device(strFixture());
  await d.start(undefined);
  try {
    const r = await d.getPressure();
    assert.equal(r.data.pressure.fields.maskPressure95[0].digital[0], 12);
    assert.equal(r.data.pressure.fields.mode, undefined);
    assert.equal(r.data.pressure.channels, undefined);
    assert.equal(
      r.data.pressure.representation,
      "vendor-record-summary-not-waveform",
    );
  } finally {
    await d.disconnect();
  }
});
test("range reads remain lazy, idle streams never prefetch,and final record ends without another payload read", async () => {
  const bytes = strFixture(),
    file = binaryFile(bytes),
    calls = [],
    d = device(
      {
        size: file.size,
        read: (at, n, s) => {
          calls.push([at, n]);
          return file.read(at, n, s);
        },
      },
      { fromRecord: 1, toRecord: 2 },
    );
  await d.start(undefined);
  try {
    const before = calls.length,
      it = d.stream("profile");
    assert.equal(calls.length, before);
    const first = await it.next();
    assert.equal(first.value.data.profile.recordIndex, 1);
    const held = calls.length;
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(calls.length, held);
    assert.equal((await it.next()).done, true);
    assert.equal(calls.length, held);
  } finally {
    await d.disconnect();
  }
});
test("empty finite range returns explicit null rather than invented zero-valued settings", async () => {
  const c = connect(strFixture(), { fromRecord: 1, toRecord: 1 });
  await c.ready;
  try {
    const r = await c.read();
    assert.equal(r.data, null);
    assert.equal(r.raw.record, null);
    assert.equal(r.done, true);
  } finally {
    await c.close();
  }
});
test("concurrent native record reads use the canonical exclusive owner", async () => {
  const bytes = strFixture(),
    file = binaryFile(bytes);
  let unblock;
  const c = connect({
    size: file.size,
    read: async (at, n, s) => {
      if (at >= 256 * 10)
        await new Promise((r) => {
          unblock = r;
        });
      return file.read(at, n, s);
    },
  });
  await c.ready;
  try {
    const pending = c.read();
    await assert.rejects(c.read(), (e) => e.code === "busy");
    unblock();
    assert.equal((await pending).data.recordIndex, 0);
  } finally {
    await c.close();
  }
});
test("invalid/truncated containers and wrong transport never produce STR output and close once", async () => {
  let closes = 0;
  const c = connect(strFixture().subarray(0, -1), {
    open: () => ({
      input: strFixture().subarray(0, -1),
      close: () => {
        closes++;
      },
    }),
  });
  await assert.rejects(c.ready);
  await c.close();
  assert.equal(closes, 1);
  assert.throws(() =>
    connect(strFixture(), { source: { ...source, transport: "bluetooth" } }),
  );
  assert.throws(() => connect(strFixture(), { physical: "yes" }));
});
test("timeout acknowledges a late opener and close remains idempotent", async () => {
  let resolve,
    closes = 0;
  const c = connect(undefined, {
    open: () =>
      new Promise((r) => {
        resolve = r;
      }),
    timeoutMs: 5,
    closeTimeoutMs: 100,
  });
  await assert.rejects(c.ready);
  resolve({
    input: strFixture(),
    close: () => {
      closes++;
    },
  });
  const receipt = await c.close();
  assert.equal(receipt.forced, false);
  await c.close();
  assert.equal(closes, 1);
});
test("card STR path pins kind/source/lease and never picks or merges backup files", async () => {
  const b = strFixture();
  let closes = 0,
    opens = 0;
  const card = createResmedCard(
    [
      "STR.edf",
      "STR_Backup/STR_20261001.edf",
      "DATALOG/20261001_120000_BRP.edf",
    ].map((path) => ({
      path,
      size: b.length,
      open: () => {
        opens++;
        return {
          input: b,
          close: () => {
            closes++;
          },
        };
      },
    })),
    { source },
  );
  assert.equal(opens, 0);
  assert.throws(() => card.strDevice("DATALOG/20261001_120000_BRP.edf"));
  assert.throws(() => card.strDevice("not-selected.edf"));
  const first = createHealthApi({
      pap: card.strDevice("STR_Backup/STR_20261001.edf"),
    }).device("pap"),
    blocked = createHealthApi({
      pap: card.strDevice("STR_Backup/STR_20261001.edf"),
    }).device("pap");
  await first.start(undefined);
  try {
    await assert.rejects(blocked.start(undefined));
    const r = await first.getProfile();
    assert.equal(
      r.raw.source.connectionId,
      JSON.stringify(["selected-card", "STR_Backup/STR_20261001.edf"]),
    );
    assert.equal(r.raw.source.deviceId, "host-selected-pap");
    assert.equal(opens, 1);
  } finally {
    await first.disconnect();
  }
  const next = createHealthApi({
    pap: card.strDevice("STR_Backup/STR_20261001.edf"),
  }).device("pap");
  await next.start(undefined);
  await next.disconnect();
  assert.equal(closes, 2);
});
test("card native cleanup without acknowledgment quarantines the STR file from reopening", async () => {
  const b = strFixture();
  let opens = 0;
  const card = createResmedCard(
      [
        {
          path: "STR.edf",
          size: b.length,
          open: () => {
            opens++;
            return { input: b, close: () => ({ forced: true }) };
          },
        },
      ],
      { source },
    ),
    d = createHealthApi({
      p: card.strDevice("STR.edf", { closeTimeoutMs: 5 }),
    }).device("p");
  await d.start(undefined);
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, true);
  const again = createHealthApi({ p: card.strDevice("STR.edf") }).device("p");
  await assert.rejects(again.start(undefined));
  assert.equal(opens, 1);
});
