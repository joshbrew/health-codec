import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import { resmedSessionsDevice } from "../dist/files/resmed.js";
import {
  selectedCard,
  sessionStr,
  numericDetail,
  eventDetail,
  identification,
  patch,
  sessionOptions as setup,
  source,
  brp,
  pld,
  eve,
} from "./fixtures/resmed-sessions.mjs";
test("closed STR windows associate independent detail stamps/folders with checked clocks/serials;event files partition by native TAL", async () => {
  const { card, opens, closes, reads } = selectedCard();
  assert.equal(opens.length, 0);
  const r = await card.sessions(setup);
  assert.equal(r.kind, "resmed-session-report");
  assert.equal(r.complete, true);
  assert.equal(r.allFilesAssociated, true);
  assert.equal(r.sessions.length, 4);
  assert.equal(r.recordingOverlaps.length, 0);
  assert.deepEqual(
    r.sessions.map((s) => [s.startSeconds, s.endSeconds]),
    [
      [3600, 7200],
      [10800, 14400],
      [90000, 93600],
      [97200, 100800],
    ],
  );
  assert.equal(r.files.find((f) => f.file.path === brp).status, "associated");
  assert.equal(r.files.find((f) => f.file.path === pld).status, "associated");
  const events = r.files.find((f) => f.file.path === eve);
  assert.equal(events.status, "partitioned");
  assert.equal(events.segments.length, 2);
  assert.equal(events.segments[0].startSeconds, 3600);
  assert.equal(events.segments[0].endSeconds, 3601.5);
  assert.equal(
    events.records[0].record.signals[0].annotations[1].texts[0],
    "native event A",
  );
  assert.deepEqual(r.str.reportedSerial, {
    state: "present",
    values: ["00001234"],
  });
  assert.equal(r.identification.data.reported.serialNumber.value, "00001234");
  assert.equal(r.source.deviceId, "host-selected-pap");
  assert.equal(
    events.source.connectionId,
    JSON.stringify(["selected-card", eve]),
  );
  assert.ok(
    r.str.records[0].raw.record.signals[0].digital instanceof Int16Array,
  );
  assert.equal(r.str.records[0].data.unmapped[0].digital[0], -7);
  assert.equal(r.str.records[0].data.settings.mode[0].physical, undefined);
  assert.equal(reads.filter(([p, at]) => p === brp && at >= 512).length, 0);
  assert.equal(reads.filter(([p, at]) => p === pld && at >= 512).length, 0);
  assert.deepEqual(opens, closes);
  assert.ok(r.counts.intervalChecks < 20);
});
test("generic getProfile/finite stream/native tools expose the same complete report with no invented sleep or treatment APIs", async () => {
  const { card, opens } = selectedCard(),
    d = createHealthApi({ p: card.sessionsDevice(setup) }).device("p");
  assert.equal(opens.length, 0);
  await d.start(undefined);
  try {
    const it = d.stream("profile"),
      a = await it.next();
    assert.equal(a.value.data.profile.kind, "resmed-session-report");
    assert.equal(a.value.data.profile.complete, true);
    assert.strictEqual(a.value.raw, d.api.connection().metadata());
    assert.equal((await it.next()).done, true);
    assert.equal((await d.getSleep()).status, "unsupported");
    assert.equal(d.specific, undefined);
  } finally {
    await d.disconnect();
  }
});
test("definition snapshots path/date/parser options before common setup and preserves host source ownership", async () => {
  const { card } = selectedCard(),
    paths = [brp],
    options = { ...setup, paths },
    d = createHealthApi({ p: card.sessionsDevice(options) }).device("p");
  paths[0] = pld;
  options.strStartDate = "2020-01-01";
  await d.start(undefined);
  try {
    const r = await d.getProfile();
    assert.equal(r.data.profile.files[0].file.path, brp);
    assert.equal(r.data.profile.clock.origin.date, "2026-10-01");
  } finally {
    await d.disconnect();
  }
  const good = await card.sessions({ ...setup, paths: [] });
  for (const changed of [
    { ...good, source: { ...source, targetUserId: "foreign-owner" } },
    { ...good, str: { ...good.str, close: { forced: true } } },
    {
      ...good,
      identification: { ...good.identification, close: { forced: true } },
    },
  ]) {
    const bad = createHealthApi({
      p: resmedSessionsDevice({ source, load: async () => changed }),
    }).device("p");
    await assert.rejects(bad.start(undefined));
  }
});
test("all slots and unresolved aligned-channel states survive without noon filling,negative sentinel repair or reversed intervals", async () => {
  const { card } = selectedCard([
      [
        "STR.edf",
        sessionStr({
          on: [[0, -1, 1441, 60, 90, 100]],
          off: [[30, -1, 1450, 60, 30, 120]],
        }),
      ],
      [brp, numericDetail()],
    ]),
    r = await card.sessions({ ...setup, identificationPath: false });
  assert.deepEqual(
    r.maskSlots.map((s) => s.state),
    [
      "zero-boundary-unresolved",
      "negative-sentinel",
      "out-of-range",
      "nonpositive-span",
      "nonpositive-span",
      "closed",
    ],
  );
  assert.equal(r.sessions.length, 1);
  assert.deepEqual(
    r.maskSlots.map((s) => s.onMinute),
    [0, -1, 1441, 60, 90, 100],
  );
  assert.equal(r.str.records[0].data.mask.fields.on[0].digital[0], 0);
  const mismatch = selectedCard([
    ["STR.edf", sessionStr({ on: [[60, 180]], off: [[120]] })],
  ]);
  const m = await mismatch.card.sessions(setup);
  assert.deepEqual(m.unresolvedStrRecords, [
    { recordIndex: 0, reason: "different-sample-count" },
  ]);
  assert.equal(m.sessions.length, 0);
  assert.equal(m.allFilesAssociated, false);
});
test("zero/daily-shape/header date discrepancies remain native evidence and never repair the STR clock", async () => {
  for (const [bytes, issue] of [
    [sessionStr({ duration: 43200 }), "non-daily-or-discontinuous"],
    [sessionStr({ time: "10.22.33" }), "header-date-or-noon-conflict"],
    [sessionStr({ date: "02.10.26" }), "header-date-or-noon-conflict"],
    [
      sessionStr({ annotationRecords: ["+1\x14\x14\0", "+86401\x14\x14\0"] }),
      "record-day-onset-conflict",
    ],
  ]) {
    const { card } = selectedCard([
        ["STR.edf", bytes],
        [brp, numericDetail()],
      ]),
      r = await card.sessions(setup);
    assert.equal(r.str.clockIssue, issue);
    assert.equal(r.sessions.length, 0);
    assert.equal(r.files[0].issue, "str-clock-unresolved");
    assert.equal(r.complete, true);
    assert.equal(r.allFilesAssociated, false);
  }
});
test("detail filename/header conflicts and unrecognized header date formats block links without changing raw calendars", async () => {
  for (const [bytes, issue] of [
    [numericDetail({ time: "13.00.01" }), "header-calendar-conflict"],
    [numericDetail({ date: "01/10/26" }), "header-calendar-unresolved"],
  ]) {
    const { card } = selectedCard([
        ["STR.edf", sessionStr()],
        [brp, bytes],
      ]),
      r = await card.sessions(setup);
    assert.equal(r.files[0].issue, issue);
    assert.equal(r.files[0].segments.length, 0);
    assert.equal(
      r.files[0].header.startTime,
      issue === "header-calendar-conflict" ? "13.00.01" : "13.00.00",
    );
    if (issue === "header-calendar-unresolved")
      assert.equal(r.files[0].header.startDate, "01/10/26");
    assert.equal(r.allFilesAssociated, false);
  }
});
test("strict SRN tokens preserve missing,empty,embedded and duplicate declarations instead of selecting a winner", async () => {
  for (const [text, state] of [
    ["native SRN=", "empty"],
    ["xSRN=00001234", "missing"],
    ["SRN=00001234 SRN=00001234", "ambiguous"],
    ["no serial", "missing"],
  ]) {
    const { card } = selectedCard([
        ["STR.edf", sessionStr()],
        [brp, numericDetail({ serial: text })],
      ]),
      r = await card.sessions(setup);
    assert.equal(r.files[0].reportedSerial.state, state);
    assert.equal(r.files[0].issue, "serial-unresolved");
    assert.equal(r.files[0].header.recording, text);
    assert.equal(r.sessions[0].files.length, 0);
  }
});
test("STR/detail/Identification serial disagreements block associations without reassigning owner or machine", async () => {
  for (const entries of [
    [
      ["STR.edf", sessionStr()],
      [brp, numericDetail({ serial: "SRN=other" })],
    ],
    [
      ["STR.edf", sessionStr()],
      ["Identification.json", identification("other")],
      [brp, numericDetail()],
    ],
  ]) {
    const { card } = selectedCard(entries),
      r = await card.sessions(setup);
    assert.equal(r.files[0].issue, "serial-conflict");
    assert.equal(r.allFilesAssociated, false);
    assert.equal(r.source.targetUserId, "synthetic-owner");
    assert.equal(r.files[0].source.deviceId, "host-selected-pap");
  }
});
test("malformed preferred Identification JSON does not fall back to TGT or open STR/detail sources", async () => {
  const { card, opens, closes } = selectedCard([
    ["STR.edf", sessionStr()],
    ["Identification.json", new TextEncoder().encode("{bad")],
    ["Identification.tgt", new TextEncoder().encode("#SRN 00001234")],
    [brp, numericDetail()],
  ]);
  await assert.rejects(card.sessions(setup));
  assert.deepEqual(opens, ["Identification.json"]);
  assert.deepEqual(closes, opens);
});
test("half-open event boundaries and durations keep native annotation indices;cross-boundary events stay overlap-only", async () => {
  const { card } = selectedCard([
      ["STR.edf", sessionStr()],
      [
        eve,
        eventDetail({
          annotationRecords: [
            "+0\x14\x14\0+7200\x14at off\x14\0+10800\x14at next on\x14\0+7199\x152\x14cross off\x14\0",
          ],
        }),
      ],
    ]),
    r = await card.sessions(setup),
    f = r.files[0];
  assert.deepEqual(
    f.segments.map((s) => s.status),
    ["unmatched", "associated", "overlap-only"],
  );
  assert.deepEqual(
    f.segments.map((s) => s.annotationIndex),
    [1, 2, 3],
  );
  assert.equal(f.status, "partial");
  assert.equal(
    f.records[0].record.signals[0].annotations[3].durationSeconds,
    2,
  );
  assert.ok(f.records[0].record.signals[0].raw instanceof Uint8Array);
});
test("explicit tolerance handles minute-resolution boundaries without hidden snapping or altering native EDF times", async () => {
  const path = "DATALOG/20261001_130030_BRP.edf",
    entries = [
      ["STR.edf", sessionStr()],
      [path, numericDetail({ time: "13.00.30", duration: 1800 })],
    ],
    a = await selectedCard(entries).card.sessions(setup),
    b = await selectedCard(entries).card.sessions({
      ...setup,
      toleranceSeconds: 30,
    });
  assert.equal(a.files[0].segments[0].status, "overlap-only");
  assert.equal(b.files[0].status, "associated");
  assert.equal(
    a.files[0].segments[0].endSeconds,
    b.files[0].segments[0].endSeconds,
  );
  assert.equal(b.clock.toleranceSeconds, 30);
  assert.equal(b.files[0].header.startTime, "13.00.30");
});
test("overlapping STR windows retain competing candidates and never pick a session", async () => {
  const path = "DATALOG/20261001_133500_BRP.edf",
    { card } = selectedCard([
      ["STR.edf", sessionStr({ on: [[60, 90]], off: [[120, 150]] })],
      [path, numericDetail({ time: "13.35.00", duration: 120 })],
    ]),
    r = await card.sessions(setup);
  assert.equal(r.files[0].status, "ambiguous");
  assert.equal(r.files[0].segments[0].sessionIds.length, 2);
  assert.ok(r.sessions.every((s) => s.overlappingStrWindow));
  assert.ok(r.sessions.every((s) => s.files.length === 0));
});
test("same-family overlapping numeric files are retained and reported without deduplication or sample merging", async () => {
  const second = "DATALOG/20261001_130500_BRP.edf",
    { card } = selectedCard([
      ["STR.edf", sessionStr()],
      [brp, numericDetail()],
      [second, numericDetail({ time: "13.05.00" })],
    ]),
    r = await card.sessions(setup);
  assert.equal(r.files.length, 2);
  assert.equal(r.recordingOverlaps.length, 1);
  assert.deepEqual(r.recordingOverlaps[0], {
    kind: "BRP",
    firstPath: brp,
    secondPath: second,
    startSeconds: 3900,
    endSeconds: 4800,
  });
  assert.equal(r.allFilesAssociated, false);
  assert.equal(r.sessions[0].files.length, 2);
});
test("discontinuous numeric files require record timing;empty and annotation-less event files remain explicitly blocked", async () => {
  const { card } = selectedCard([
      ["STR.edf", sessionStr()],
      [brp, patch(eventDetail({ reserved: "EDF+D" }), 176, 8, "13.00.00")],
      [pld, new Uint8Array()],
      [eve, numericDetail({ time: "12.00.00" })],
    ]),
    r = await card.sessions(setup);
  assert.deepEqual(
    [brp, eve, pld].map(
      (path) => r.files.find((f) => f.file.path === path).issue,
    ),
    [
      "discontinuous-numeric-recording",
      "annotation-channel-missing",
      "empty-file",
    ],
  );
  assert.ok(r.files.every((f) => f.segments.length === 0));
  assert.equal(r.complete, true);
});
test("daily ordinal and explicit century anchors cross leap/year boundaries without UTC,DST or Date conversion", async () => {
  for (const [anchor, headerDate, nextDate, stamp] of [
    ["2000-02-28", "28.02.00", "29.02.00", "20000229"],
    ["2100-02-28", "28.02.00", "01.03.00", "21000301"],
    ["2026-12-31", "31.12.26", "01.01.27", "20270101"],
  ]) {
    const path = "DATALOG/" + stamp + "_130000_BRP.edf",
      { card } = selectedCard([
        ["STR.edf", sessionStr({ date: headerDate })],
        [path, numericDetail({ date: nextDate })],
      ]),
      r = await card.sessions({ ...setup, strStartDate: anchor });
    assert.equal(r.files[0].segments[0].startSeconds, 90000);
    assert.equal(r.files[0].status, "associated");
    assert.equal(r.clock.origin.date, anchor);
    assert.equal(r.clock.utc, undefined);
  }
});
test("selected STR ranges retain original record indices and day offsets;empty ranges do not fabricate sessions", async () => {
  const a = await selectedCard().card.sessions({
    ...setup,
    fromRecord: 1,
    toRecord: 2,
  });
  assert.deepEqual(
    a.str.records.map((r) => r.data.recordIndex),
    [1],
  );
  assert.equal(a.sessions[0].startSeconds, 90000);
  assert.equal(a.files[0].status, "unmatched");
  const b = await selectedCard().card.sessions({
    ...setup,
    fromRecord: 1,
    toRecord: 1,
    paths: [],
  });
  assert.equal(b.str.records.length, 0);
  assert.equal(b.sessions.length, 0);
  assert.equal(b.allFilesAssociated, false);
});
test("invalid clock/path/calendar/options and input-count limits fail before opening any source", async () => {
  const { card, opens } = selectedCard();
  for (const extra of [
    { clock: "UTC" },
    { strStartDate: "2100-02-29" },
    { strPath: "missing.edf" },
    { paths: [brp, brp] },
    { paths: ["Identification.json"] },
    { maxFiles: 1 },
    { maxHeaderBytes: 256 },
    { toleranceSeconds: 61 },
    { identificationPath: "STR.edf" },
  ])
    await assert.rejects(card.sessions({ ...setup, ...extra }));
  assert.equal(opens.length, 0);
});
test("STR record/native-byte budgets preflight payloads and acknowledge every opened handle", async () => {
  for (const extra of [{ maxStrRecords: 1 }, { maxNativeBytes: 512 }]) {
    const { card, opens, closes, reads } = selectedCard();
    await assert.rejects(
      card.sessions({ ...setup, identificationPath: false, ...extra }),
      (e) => e.code === "capacity",
    );
    assert.deepEqual(opens, ["STR.edf"]);
    assert.deepEqual(closes, opens);
    assert.equal(reads.filter(([, at]) => at >= 1536).length, 0);
  }
});
test("mask-slot,event-record,association and comparison budgets reject boundedly and close the active owner", async () => {
  for (const extra of [
    { maxMaskSlots: 1 },
    { maxAssociations: 1 },
    { maxComparisons: 1 },
  ]) {
    const { card, opens, closes } = selectedCard();
    await assert.rejects(
      card.sessions({ ...setup, ...extra }),
      (e) => e.code === "capacity",
    );
    assert.deepEqual(opens, closes);
  }
  const { card, opens, closes } = selectedCard([
    ["STR.edf", sessionStr()],
    [
      eve,
      eventDetail({
        annotationRecords: [
          "+0\x14\x14\0+3600\x14one\x14\0",
          "+86400\x14\x14\0+90000\x14two\x14\0",
        ],
      }),
    ],
  ]);
  await assert.rejects(
    card.sessions({ ...setup, maxEventRecords: 1 }),
    (e) => e.code === "capacity",
  );
  assert.deepEqual(opens, closes);
});
test("abort during native reading closes the owned handle and prevents opening the next selected file", async () => {
  const controller = new AbortController(),
    { card, opens, closes } = selectedCard(undefined, {
      readHook: (path, at) => {
        if (path === brp && at === 0) controller.abort();
      },
    });
  await assert.rejects(
    card.sessions({ ...setup, paths: [brp, pld], signal: controller.signal }),
    (e) => e.code === "aborted",
  );
  assert.ok(!opens.includes(pld));
  assert.deepEqual(closes, opens);
});
test("whole-operation deadline aborts a late opener and acknowledges its eventual handle exactly once", async () => {
  const { card, opens, closes } = selectedCard(undefined, {
    openHook: async (path, signal) => {
      if (path === brp)
        await new Promise((resolve) => {
          signal.addEventListener("abort", resolve, { once: true });
          if (signal.aborted) resolve();
        });
    },
  });
  await assert.rejects(
    card.sessions({
      ...setup,
      paths: [brp, pld],
      operationTimeoutMs: 20,
      timeoutMs: 1000,
      closeTimeoutMs: 100,
    }),
    (e) => e.code === "deadline",
  );
  assert.ok(!opens.includes(pld));
  assert.deepEqual(closes, opens);
});
test("whole-operation deadline also bounds synchronous host processing when timers cannot fire", async () => {
  const { card, opens, closes } = selectedCard(undefined, {
    readHook: (path, at) => {
      if (path === brp && at === 0) {
        const end = performance.now() + 120;
        while (performance.now() < end) {
          /* simulate blocking host I/O */
        }
      }
    },
  });
  await assert.rejects(
    card.sessions({
      ...setup,
      paths: [brp, pld],
      operationTimeoutMs: 100,
      timeoutMs: 1000,
    }),
    (e) => e.code === "deadline",
  );
  assert.ok(opens.includes(brp));
  assert.ok(!opens.includes(pld));
  assert.deepEqual(closes, opens);
});
test("forced STR close returns incomplete native evidence,withholds common readiness and quarantines the selected path", async () => {
  const { card, opens } = selectedCard(undefined, {
      closeHook: (path) => (path === "STR.edf" ? { forced: true } : undefined),
    }),
    r = await card.sessions(setup);
  assert.equal(r.complete, false);
  assert.equal(r.str.close.forced, true);
  assert.equal(r.files.length, 0);
  assert.ok(!opens.includes(brp));
  await assert.rejects(card.sessions(setup));
  const other = selectedCard(undefined, {
      closeHook: (path) => (path === "STR.edf" ? { forced: true } : undefined),
    }),
    d = createHealthApi({ p: other.card.sessionsDevice(setup) }).device("p");
  await assert.rejects(d.start(undefined));
});
test("forced detail close clears its associations and stops before the next file", async () => {
  const { card, opens } = selectedCard(undefined, {
      closeHook: (path) => (path === brp ? { forced: true } : undefined),
    }),
    r = await card.sessions({ ...setup, paths: [brp, pld] });
  assert.equal(r.complete, false);
  assert.equal(r.files[0].issue, "cleanup-unacknowledged");
  assert.equal(r.files[0].segments.length, 0);
  assert.equal(r.sessions[0].files.length, 0);
  assert.ok(!opens.includes(pld));
});
