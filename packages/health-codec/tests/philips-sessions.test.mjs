import test from "node:test";
import assert from "node:assert/strict";
import {
  createPhilipsCard,
  philipsSessionsDevice,
} from "../dist/files/philips-pap.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  prs1Source as source,
  joinPrs1 as join,
} from "./fixtures/philips-prs1.mjs";
import { sessionBytes as bytes } from "./fixtures/philips-sessions.mjs";
const A = "P0/00000099.001",
  D = "P1/00000088.002",
  W = "P1/00000077.005",
  B = "P2/00000066.001";
const tick = () => new Promise((r) => setTimeout(r, 0));
const entry = (path, input, extra = {}) => ({
  path,
  size: input.length,
  open: () => ({ input }),
  ...extra,
});
const card = (a = bytes("anchor"), d = bytes("event"), extra = []) =>
  createPhilipsCard([entry(A, a), entry(D, d), ...extra], { source });
const options = (more = {}) => ({
  anchorPaths: [A],
  paths: [D],
  clock: "shared-device-reported-seconds",
  ...more,
});
const collect = (a, d, more = {}, extra = []) =>
  card(a, d, extra).sessions(options(more));

test("selected native headers associate cross-directory evidence despite filename-ID mismatch,retaining all bytes and source", async () => {
  const r = await collect(undefined, undefined, { paths: [D, W] }, [
    entry(W, bytes("wave")),
  ]);
  assert.equal(r.complete, true);
  assert.equal(r.allDetailsAssociated, true);
  assert.deepEqual(
    r.anchors.map((a) => [a.sessionIdRaw, a.startRawSeconds, a.endRawSeconds]),
    [[7, 1000, 1035]],
  );
  assert.deepEqual(r.anchors[0].masks, [
    {
      onRecordIndex: 1,
      offRecordIndex: 2,
      startRawSeconds: 1010,
      endRawSeconds: 1030,
    },
  ]);
  assert.deepEqual(
    r.associations.map((a) => a.status),
    ["associated", "associated"],
  );
  assert.equal(r.associations[1].nominalDurationSeconds, 4);
  assert.equal(r.associations[1].nominalEndRawSeconds, 1014);
  assert.equal(r.associations[1].verifiedDurationSeconds, null);
  assert.equal(r.clock.epoch, null);
  assert.equal(
    r.counts.nativeBytes,
    bytes("anchor").length + bytes("event").length + bytes("wave").length,
  );
  for (const [i, name] of ["anchor", "event", "wave"].entries()) {
    assert.deepEqual(r.files[i].readings[0].chunk.raw, bytes(name));
    assert.equal(r.files[i].close.forced, false);
    assert.equal(r.files[i].source.targetUserId, source.targetUserId);
    assert.equal(
      r.files[i].source.connectionId,
      JSON.stringify([source.connectionId, r.files[i].file.path]),
    );
  }
  assert.equal(r.source.connectionId, source.connectionId);
  assert.ok(Object.isFrozen(r.associations));
});
test("support selection defaults to none and never reads properties,backups or unselected files", async () => {
  let opened = 0;
  const c = createPhilipsCard(
    [
      entry(A, bytes("anchor")),
      entry(D, bytes("event"), {
        open: () => {
          opened++;
          throw Error("unselected");
        },
      }),
      entry("PROP.TXT", new TextEncoder().encode("SN=not-owner"), {
        open: () => {
          throw Error("unselected");
        },
      }),
    ],
    { source },
  );
  const r = await c.sessions({
    anchorPaths: [A],
    clock: "shared-device-reported-seconds",
  });
  assert.equal(opened, 0);
  assert.equal(r.files.length, 1);
  assert.equal(r.associations.length, 0);
  assert.equal(r.allDetailsAssociated, false);
});
test("every anchor chunk is considered and reused native IDs are partitioned by explicit nonoverlapping clock windows", async () => {
  const r = await collect(
    join(bytes("anchor"), bytes("later"), bytes("other-id")),
    join(bytes("event"), bytes("later-event")),
  );
  assert.equal(r.anchors.length, 3);
  assert.equal(r.files[0].readings.length, 3);
  // Different IDs overlap at2000: all candidates are retained and ambiguous,not silently first-wins.
  assert.equal(r.associations[0].status, "associated");
  assert.equal(r.associations[1].status, "ambiguous");
  assert.equal(r.associations[1].nativeAnchorIds.length, 2);
  const clean = await collect(
    join(bytes("anchor"), bytes("later")),
    join(bytes("event"), bytes("later-event")),
  );
  assert.deepEqual(
    clean.associations.map((a) => a.status),
    ["associated", "associated"],
  );
  assert.notDeepEqual(
    clean.associations[0].anchorIds,
    clean.associations[1].anchorIds,
  );
  assert.equal(
    clean.associations[0].nativeAnchorIds,
    clean.associations[1].nativeAnchorIds,
  );
});
test("duplicate anchors are preserved as competing evidence even when byte-identical", async () => {
  const r = await collect(bytes("anchor"), undefined, { anchorPaths: [A, B] }, [
    entry(B, bytes("anchor")),
  ]);
  assert.equal(r.anchors.length, 2);
  assert.equal(r.associations[0].status, "ambiguous");
  assert.equal(r.associations[0].anchorIds.length, 2);
  assert.ok(
    r.anchors.every(
      (a) =>
        a.issues.includes("overlapping-anchor") &&
        a.overlappingAnchorIds.length === 1,
    ),
  );
});
test("an overlapping different session ID is explicit ambiguity,not a hidden exact-ID preference", async () => {
  const r = await collect(join(bytes("anchor"), bytes("overlap-other-id")));
  assert.equal(r.associations[0].nativeAnchorIds.length, 1);
  assert.equal(r.associations[0].anchorIds.length, 1);
  assert.equal(r.associations[0].status, "ambiguous");
});
test("equipment windows are half-open and nominal interval extents cannot overrun their anchor", async () => {
  for (const name of ["before", "at-end"]) {
    const r = await collect(undefined, bytes(name));
    assert.equal(r.associations[0].status, "outside-anchor");
  }
  const r = await collect(undefined, undefined, { paths: [W] }, [
    entry(W, bytes("overrun")),
  ]);
  assert.equal(r.associations[0].status, "nominal-extent-outside-anchor");
  assert.equal(r.associations[0].nominalEndRawSeconds, 1037);
});
test("native format/session matching never promotes filename,properties,version or family guesses", async () => {
  for (const name of ["wrong-id", "wrong-family", "wrong-version"]) {
    const r = await collect(undefined, bytes(name));
    assert.notEqual(r.associations[0].status, "associated");
    assert.equal(r.associations[0].anchorIds.length, 0);
  }
});
test("unsupported report families remain raw unresolved evidence", async () => {
  const r = await collect(bytes("unsupported-anchor"));
  assert.equal(r.anchors[0].report, null);
  assert.deepEqual(r.anchors[0].issues, ["unsupported-report-format"]);
  assert.equal(r.anchors[0].startRawSeconds, null);
  assert.deepEqual(
    r.files[0].readings[0].chunk.raw,
    bytes("unsupported-anchor"),
  );
});
test("unclosed masks,missing/duplicate/reordered equipment,zero duration and clock barriers never establish bounds", async () => {
  for (const name of [
    "zero",
    "no-off",
    "no-mask-off",
    "off-first",
    "double-on",
    "clock-barrier",
    "after-off",
  ]) {
    const r = await collect(bytes(name));
    assert.equal(r.anchors[0].startRawSeconds, null, name);
    assert.ok(r.anchors[0].issues.length, name);
    assert.equal(
      r.associations[0].status,
      name === "after-off" ? "unmatched" : "anchor-unresolved",
      name,
    );
  }
  const r = await collect(bytes("after-off"));
  assert.ok(r.anchors[0].issues.includes("record-outside-equipment"));
});
test("an unresolved reused-ID anchor blocks a seemingly unique successful association", async () => {
  const r = await collect(join(bytes("anchor"), bytes("no-off")));
  assert.equal(r.associations[0].anchorIds.length, 1);
  assert.equal(r.associations[0].status, "anchor-unresolved");
});
test("UInt32 clock overflow is fenced without wrap repair or UTC conversion", async () => {
  const r = await collect(bytes("overflow"));
  assert.equal(r.anchors[0].endRawSeconds, null);
  assert.ok(r.anchors[0].issues.includes("timestamp-word-overflow"));
});
test("same-role same-origin supporting chunks retain every competitor;split files with distinct origins remain separate", async () => {
  const r = await collect(undefined, join(bytes("event"), bytes("event")));
  assert.deepEqual(
    r.associations.map((a) => a.status),
    ["competing-support", "competing-support"],
  );
  assert.deepEqual(r.associations[0].competingChunks, [
    { path: D, chunkIndex: 1 },
  ]);
  assert.equal(r.files[1].readings.length, 2);
  const clean = await collect(
    undefined,
    undefined,
    { paths: [W, "P2/00000055.005"] },
    [entry(W, bytes("wave")), entry("P2/00000055.005", bytes("wave2"))],
  );
  assert.equal(clean.allDetailsAssociated, true);
  assert.equal(clean.associations.length, 2);
});
test("unsupported role layouts never become associated based on their session ID alone", async () => {
  const r = await collect(undefined, undefined, { paths: [W] }, [
    entry(W, bytes("wrong-wave-layout")),
  ]);
  assert.equal(r.associations[0].status, "unsupported-role-layout");
  assert.equal(r.allDetailsAssociated, false);
});
test("exact-path,machine,role,clock and parser validation happens before any file opens", async () => {
  let opened = 0;
  const c = createPhilipsCard(
    [
      entry(A, bytes("anchor"), {
        open: () => {
          opened++;
          throw Error("open");
        },
      }),
      entry(D, bytes("event")),
      entry("other/P0/00000011.002", bytes("event")),
    ],
    { source },
  );
  for (const more of [
    { clock: undefined },
    { clock: "utc" },
    { anchorPaths: [] },
    { anchorPaths: [A, A] },
    { paths: [A] },
    { anchorPaths: [D] },
    { paths: ["missing"] },
    { paths: ["other/P0/00000011.002"] },
    { parser: { expected: { sessionId: 7 } } },
    { maxChunks: 0 },
    { maxNativeBytes: 0 },
    { unknown: 1 },
  ])
    await assert.rejects(c.sessions(options(more)), { code: "input" });
  assert.equal(opened, 0);
});
test("declared file/byte budgets fail before open;aggregate chunk/record/settings/link/comparison budgets fail closed", async () => {
  let opened = 0;
  const c = createPhilipsCard(
    [
      entry(A, bytes("anchor"), {
        open: () => {
          opened++;
          return { input: bytes("anchor") };
        },
      }),
      entry(D, bytes("event")),
    ],
    { source },
  );
  for (const more of [
    { maxFiles: 1 },
    { maxNativeBytes: bytes("anchor").length },
    { parser: { maxFileBytes: 1 } },
  ])
    await assert.rejects(c.sessions(options(more)), { code: "capacity" });
  assert.equal(opened, 0);
  for (const more of [
    { maxChunks: 1 },
    { maxReportRecords: 3 },
    { maxSettings: 1 },
  ])
    await assert.rejects(c.sessions(options(more)), { code: "capacity" });
  await assert.rejects(
    collect(join(bytes("anchor"), bytes("anchor")), undefined, {
      maxAssociations: 1,
    }),
    { code: "capacity" },
  );
  await assert.rejects(
    collect(
      join(bytes("anchor"), bytes("anchor"), bytes("anchor")),
      undefined,
      { maxComparisons: 1 },
    ),
    { code: "capacity" },
  );
});
test("a late CRC failure or partial EOF fails the entire collection and closes every acquired owner", async () => {
  for (const suffix of [
    (() => {
      const b = bytes("event");
      b[b.length - 1] ^= 1;
      return b;
    })(),
    new Uint8Array([2]),
  ]) {
    let closed = 0;
    const c = createPhilipsCard(
      [
        entry(A, bytes("anchor"), {
          open: () => ({
            input: bytes("anchor"),
            close: () => {
              closed++;
            },
          }),
        }),
        entry(D, join(bytes("event"), suffix), {
          open: () => ({
            input: join(bytes("event"), suffix),
            close: () => {
              closed++;
            },
          }),
        }),
      ],
      { source },
    );
    await assert.rejects(c.sessions(options()));
    assert.equal(closed, 2);
  }
});
test("collection readiness waits for acknowledged close and retains the canonical same-path lease", async () => {
  let ack,
    closed = 0,
    settled = false;
  const c = createPhilipsCard(
    [
      entry(A, bytes("anchor"), {
        open: () => ({
          input: bytes("anchor"),
          close: () =>
            new Promise((r) => {
              closed++;
              ack = r;
            }),
        }),
      }),
    ],
    { source },
  );
  const pending = c.sessions(options({ paths: [] }));
  pending.then(() => {
    settled = true;
  });
  while (!ack) await tick();
  assert.equal(closed, 1);
  assert.equal(settled, false);
  await assert.rejects(c.sessions(options({ paths: [] })));
  ack();
  assert.equal((await pending).complete, true);
});
test("forced close exposes no successful report and quarantines the path until native acknowledgement", async () => {
  let ack;
  const c = createPhilipsCard(
    [
      entry(A, bytes("anchor"), {
        open: () => ({
          input: bytes("anchor"),
          close: () =>
            new Promise((r) => {
              ack = r;
            }),
        }),
      }),
    ],
    { source },
  );
  await assert.rejects(c.sessions(options({ paths: [], closeTimeoutMs: 5 })));
  await assert.rejects(c.sessions(options({ paths: [], closeTimeoutMs: 5 })));
  ack();
  await tick();
});
test("pre-abort opens nothing and whole-collection deadlines cover slow native reads and cleanup", async () => {
  const abort = new AbortController();
  abort.abort();
  let opened = 0,
    closed = 0,
    release;
  const pending = new Promise((r) => {
    release = r;
  });
  const c = createPhilipsCard(
    [
      entry(A, bytes("anchor"), {
        open: () => {
          opened++;
          return {
            input: {
              size: bytes("anchor").length,
              read: async (at, n) => {
                await pending;
                return bytes("anchor").subarray(at, at + n);
              },
            },
            close: () => {
              closed++;
            },
          };
        },
      }),
    ],
    { source },
  );
  await assert.rejects(
    c.sessions(options({ paths: [], signal: abort.signal })),
    { code: "aborted" },
  );
  assert.equal(opened, 0);
  await assert.rejects(
    c.sessions(
      options({
        paths: [],
        operationTimeoutMs: 15,
        timeoutMs: 100,
        closeTimeoutMs: 5,
      }),
    ),
    { code: "deadline" },
  );
  assert.equal(closed, 0);
  release();
  await tick();
  assert.equal(closed, 1);
});
test("registration snapshots path arrays/parser/options and offers only finite getProfile plus canonical native api", async () => {
  const c = card(),
    opts = options(),
    definition = c.sessionsDevice(opts);
  opts.anchorPaths[0] = "missing";
  opts.paths.length = 0;
  opts.maxChunks = 1;
  const api = createHealthApi({ pap: definition }),
    d = api.device("pap");
  await d.start(undefined);
  const r = await d.getProfile();
  assert.equal(r.status, "ok");
  assert.equal(r.data.profile.kind, "philips-session-report");
  assert.equal(r.data.profile.associations.length, 1);
  assert.notEqual((await d.getSleep()).status, "ok");
  assert.equal(d.specific, undefined);
  await d.disconnect();
});
test("native metadata/read are finite and source assignment is validated before connection readiness", async () => {
  const c = card(),
    report = await c.sessions(options());
  const api = createHealthApi({
      pap: philipsSessionsDevice({ source, load: async () => report }),
    }),
    d = api.device("pap");
  await d.start(undefined);
  assert.equal(d.api.connection().metadata().kind, "philips-session-report");
  assert.equal((await d.api.connection().read()).complete, true);
  await assert.rejects(d.api.connection().read(), { code: "closed" });
  await d.disconnect();
  assert.throws(() => d.api.connection().metadata());
  const wrong = createHealthApi({
    pap: philipsSessionsDevice({
      source,
      load: async () => ({
        ...report,
        source: { ...report.source, targetUserId: "other" },
      }),
    }),
  });
  await assert.rejects(wrong.device("pap").start(undefined));
});
