import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createHealthApi } from "../dist/api/index.js";
import { connectEdf, decodeGzip } from "../dist/files/edf-device.js";
import {
  resmedEdfDevice,
  resmedEdfProfiles,
  createResmedCard,
} from "../dist/files/resmed.js";
import { strFixture, strSource as source } from "./fixtures/resmed-str.mjs";
import {
  selectedCard,
  patch,
  sessionStr,
  numericDetail,
  eventDetail,
  sessionOptions,
  brp,
  pld,
  eve,
} from "./fixtures/resmed-sessions.mjs";
const gzip = (bytes) => new Uint8Array(gzipSync(bytes));
const reference = new Uint8Array(
    readFileSync(
      new URL("./fixtures/resmed-reference.edf.gz", import.meta.url),
    ),
  ),
  golden = JSON.parse(
    readFileSync(
      new URL("./fixtures/resmed-gzip-reference.json", import.meta.url),
      "utf8",
    ),
  );
const connection = (input, extra = {}) =>
  connectEdf(
    undefined,
    { source, open: () => ({ input }), format: "edf", gzip: {}, ...extra },
    new AbortController().signal,
  );
test("independent Python gzip header/trailer and CRC32 survive native container tools and expanded EDF records", async () => {
  let closes = 0;
  const c = connection(reference, {
    open: () => ({
      input: reference,
      close: () => {
        closes++;
      },
    }),
  });
  await c.ready;
  try {
    const container = c.container();
    assert.equal(container.metadata.kind, "gzip");
    assert.equal(container.metadata.compressedBytes, golden.compressedBytes);
    assert.equal(container.metadata.decodedBytes, golden.decodedBytes);
    assert.equal(container.metadata.integrity.crc32, golden.crc32);
    assert.equal(container.metadata.integrity.status, "matched");
    assert.equal(container.metadata.header[3] & 8, 8);
    assert.equal(container.metadata.memberLayout, "not-inferred");
    assert.deepEqual(container.raw, reference);
    const r = await c.read();
    assert.equal(r.header.signals[0].label, "Flow");
    assert.deepEqual([...r.record.signals[0].digital], [-32768, -1, 0, 32767]);
    assert.equal(r.container.integrity.crc32, golden.crc32);
    assert.equal(r.container.raw, undefined);
    assert.equal(r.record.signals[0].physical[0], -100);
    assert.equal(r.header.startDate, "01.10.26");
  } finally {
    await c.close();
  }
  assert.equal(closes, 1);
  const node = connection(Buffer.from(reference));
  await node.ready;
  try {
    assert.strictEqual(
      Object.getPrototypeOf(node.container().raw),
      Uint8Array.prototype,
    );
    assert.deepEqual(node.container().raw, reference);
    assert.strictEqual(
      Object.getPrototypeOf((await node.read()).container.header),
      Uint8Array.prototype,
    );
  } finally {
    await node.close();
  }
});
test("plain EDF preserves lazy range reads and reports a plain container without loading the whole file", async () => {
  const raw = numericDetail(),
    reads = [],
    c = connectEdf(
      undefined,
      {
        source,
        open: () => ({
          input: {
            size: raw.length,
            read: async (at, n) => {
              reads.push([at, n]);
              return raw.slice(at, at + n);
            },
          },
        }),
        format: "edf",
      },
      new AbortController().signal,
    );
  await c.ready;
  try {
    assert.deepEqual(c.container(), { metadata: { kind: "plain" }, raw: null });
    assert.deepEqual(reads, [
      [0, 256],
      [256, 256],
    ]);
    assert.deepEqual((await c.read()).container, { kind: "plain" });
  } finally {
    await c.close();
  }
});
test("independent CRC32 check vector validates actual decoded bytes and original wrapper", async () => {
  const gzipBytes = Uint8Array.from(
      Buffer.from(golden.gzipHexFor123456789, "hex"),
    ),
    r = await decodeGzip(gzipBytes);
  assert.equal(r.metadata.integrity.crc32, golden.knownCrc32);
  assert.equal(new TextDecoder().decode(r.bytes), "123456789");
  assert.deepEqual(r.raw, gzipBytes);
});
test("owned readiness and completed close release parser-state access instead of retaining decoded state through a fulfilled ready promise", async () => {
  let closes = 0;
  const c = connection(reference, {
    open: () => ({
      input: reference,
      close: () => {
        closes++;
      },
    }),
  });
  assert.equal(await c.ready, undefined);
  assert.equal(c.metadata().format, "edf");
  await c.close();
  assert.throws(
    () => c.metadata(),
    (e) => e.code === "closed",
  );
  assert.throws(
    () => c.container(),
    (e) => e.code === "closed",
  );
  await c.close();
  assert.equal(closes, 1);
});
test("card index recognizes gzip and AEV without opening,choosing or merging compressed/plain duplicates", () => {
  const { card, opens } = selectedCard([
    ["STR.edf", sessionStr()],
    ["STR.edf.gz", gzip(sessionStr())],
    [brp, numericDetail()],
    [brp + ".gz", gzip(numericDetail())],
    ["STR.crc", Uint8Array.of(1, 2, 3)],
    ["DATALOG/20261001_120000_AEV.edf", eventDetail()],
  ]);
  assert.equal(opens.length, 0);
  assert.equal(
    card.inventory.find((f) => f.path === brp + ".gz").compression,
    "gzip",
  );
  assert.equal(card.inventory.find((f) => f.path === brp + ".gz").kind, "BRP");
  assert.equal(
    card.inventory
      .find((f) => f.path === "STR.crc")
      .checksumCandidates.join(","),
    "STR.edf,STR.edf.gz",
  );
  assert.equal(
    card.inventory.find((f) => f.kind === "AEV").compression,
    "none",
  );
  assert.ok(card.groups.some((g) => g.files.length === 2));
});
test("compressed card inspection verifies the wrapper and returns original gzip bytes with decoded header evidence", async () => {
  const path = "DATALOG/20261001_120000_BRP.edf.gz",
    { card, opens, closes } = selectedCard([[path, reference]]),
    r = await card.inspect(path);
  assert.equal(r.filenameHeaderCalendar, "same-printed-fields");
  assert.equal(r.container.metadata.integrity.crc32, golden.crc32);
  assert.deepEqual(r.container.raw, reference);
  assert.equal(r.header.signals[0].label, "Flow");
  assert.equal(r.close.forced, false);
  assert.deepEqual(opens, closes);
});
test("SA2 uses the one SAD profile and retains native signed sentinels,units,rate and all CRC-channel bytes", async () => {
  assert.strictEqual(resmedEdfProfiles.SA2, resmedEdfProfiles.SAD);
  const raw = strFixture(
      [
        { label: "Pulse.1s", records: [[-1, 72]], unit: "bpm" },
        { label: "SpO2.1s", records: [[-1, 98]], unit: "%" },
        { label: "Crc16", records: [[-1, 0]], unit: "" },
      ],
      { duration: 2 },
    ),
    path = "DATALOG/20261001_000000_SA2.edf.gz";
  const { card } = selectedCard([[path, gzip(raw)]]),
    d = createHealthApi({
      p: card.device(path, "SA2", [
        { role: "pulse", label: "Pulse.1s", signalIndex: 0 },
        { role: "oxygenSaturation", label: "SpO2.1s", signalIndex: 1 },
      ]),
    }).device("p");
  await d.start(undefined);
  try {
    const r = await d.getHeartRate();
    assert.deepEqual([...r.data.heartRate.channels[0].digital], [-1, 72]);
    assert.equal(r.data.heartRate.channels[0].signal.sampleRateHz, 1);
    assert.equal(r.raw.container.kind, "gzip");
    assert.equal(r.raw.record.signals[2].digital[0], -1);
    assert.deepEqual([...r.raw.record.signals[2].raw], [255, 255, 0, 0]);
    assert.equal(r.raw.header.signals[2].label, "Crc16");
    assert.equal(
      d.api.connection().container().metadata.integrity.algorithm,
      "gzip-trailer-crc32-and-isize",
    );
  } finally {
    await d.disconnect();
  }
});
test("additional BRP event codes remain numeric native streams without clinical remapping", async () => {
  const b = strFixture(
      [
        {
          label: "TrigCycEvt.40ms",
          records: [[-32768, -1, 0, 32767]],
          unit: "native",
        },
      ],
      { duration: 2 },
    ),
    d = createHealthApi({
      p: resmedEdfDevice(
        "BRP",
        [
          {
            role: "respiratoryEventCodes",
            label: "TrigCycEvt.40ms",
            signalIndex: 0,
          },
        ],
        { source, open: () => ({ input: b }) },
      ),
    }).device("p");
  await d.start(undefined);
  try {
    const r = await d.getRespiration();
    assert.deepEqual(
      [...r.data.respiration.channels[0].digital],
      [-32768, -1, 0, 32767],
    );
    assert.equal(r.data.respiration.channels[0].signal.sampleRateHz, 2);
    assert.equal((await d.getEvents()).status, "unsupported");
  } finally {
    await d.disconnect();
  }
});
test("new PLD pressure,alveolar ventilation and spontaneous ratio roles preserve independent native units/calibration", async () => {
  const roles = [
      ["inspiratoryPressure", "Insp Pres", "cmH2O"],
      ["expiratoryPressure", "EPRPress.2s", "cmH2O"],
      ["alveolarMinuteVentilation", "AlvMinVent.2s", "L/min"],
      ["spontaneousCycleRatio", "CLRatio.2s", "%"],
      ["spontaneousTriggerRatio", "TRRatio.2s", "%"],
    ],
    b = strFixture(
      roles.map(([, label, unit], i) => ({
        label,
        unit,
        records: [[i], [i + 10]],
        physicalMin: 10,
        physicalMax: 110,
        digitalMin: -100,
        digitalMax: 100,
      })),
    ),
    d = createHealthApi({
      p: resmedEdfDevice(
        "PLD",
        roles.map(([role, label], signalIndex) => ({
          role,
          label,
          signalIndex,
        })),
        { source, open: () => ({ input: b }) },
      ),
    }).device("p");
  await d.start(undefined);
  try {
    const p = await d.getPressure();
    assert.deepEqual(
      p.data.pressure.channels.map((c) => c.signal.label),
      ["Insp Pres", "EPRPress.2s"],
    );
    assert.equal(p.data.pressure.channels[0].physical[0], 60);
    const r = await d.getRespiration();
    assert.deepEqual(
      r.data.respiration.channels.map((c) => c.signal.unit),
      ["L/min", "%", "%"],
    );
    assert.equal(r.raw.record.index, 1);
    assert.equal(r.raw.header.signals.length, 5);
  } finally {
    await d.disconnect();
  }
});
test("every source-audited exact ASCII label is selectable without locale guessing or prefix matching", async () => {
  for (const kind of ["BRP", "TCV", "PLD", "SAD", "SA2"])
    for (const [role, spec] of Object.entries(resmedEdfProfiles[kind]))
      for (const label of spec.labels) {
        const b = strFixture([{ label, records: [[7]] }]),
          d = createHealthApi({
            p: resmedEdfDevice(kind, [{ role, label, signalIndex: 0 }], {
              source,
              open: () => ({ input: b }),
            }),
          }).device("p");
        await d.start(undefined);
        await d.disconnect();
      }
});
test("AEV permits native header inspection but has no guessed event profile or session association", async () => {
  const path = "DATALOG/20261001_120000_AEV.edf",
    { card, opens } = selectedCard([
      ["STR.edf", sessionStr()],
      [path, eventDetail()],
    ]);
  assert.equal(
    (await card.inspect(path)).header.signals[0].label,
    "EDF Annotations",
  );
  const before = opens.length;
  assert.throws(() => card.device(path, "AEV", []));
  await assert.rejects(card.sessions({ ...sessionOptions, paths: [path] }));
  assert.equal(opens.length, before);
});
test("standalone newer TCV files expose unchanged trigger/cycle words and take part in explicit local session evidence", async () => {
  const path = "DATALOG/20261001_130000_TCV.edf.gz",
    input = strFixture(
      [
        {
          label: "TrigCycEvt.40ms",
          records: [[0, 1, 2, 3, 4, 5, 32767, -1]],
          unit: "code",
        },
      ],
      { duration: 1200 },
    );
  // Match the synthetic filename/header clock without changing any numeric code words.
  const fixed = gzip(
    patch(patch(input, 176, 8, "13.00.00"), 88, 80, "SRN=00001234 native"),
  );
  const c = selectedCard([
      ["STR.edf", sessionStr()],
      [path, fixed],
    ]).card,
    d = createHealthApi({
      p: c.device(path, "TCV", [
        {
          role: "respiratoryEventCodes",
          label: "TrigCycEvt.40ms",
          signalIndex: 0,
        },
      ]),
    }).device("p");
  await d.start(undefined);
  try {
    const r = await d.getRespiration();
    assert.deepEqual(
      [...r.data.respiration.channels[0].digital],
      [0, 1, 2, 3, 4, 5, 32767, -1],
    );
    assert.equal(r.data.respiration.channels[0].signal.sampleRateHz, 8 / 1200);
    assert.equal(r.raw.container.kind, "gzip");
  } finally {
    await d.disconnect();
  }
  const report = await c.sessions(sessionOptions);
  assert.equal(report.files[0].file.kind, "TCV");
  assert.equal(report.files[0].status, "associated");
  assert.equal(report.allFilesAssociated, true);
});
test("opaque checksum reads preserve odd-length bytes and all plain/gzip filename companions without claiming verification", async () => {
  const b = numericDetail(),
    { card, opens, closes } = selectedCard([
      [brp, b],
      [brp + ".gz", gzip(b)],
      [brp.slice(0, -3) + "crc", Buffer.from([0xde, 0xad, 0x7f])],
    ]),
    r = await card.checksum(brp.slice(0, -3) + "crc");
  assert.equal(r.complete, true);
  assert.equal(r.data.verification, "unverified-vendor-format");
  assert.deepEqual([...r.data.raw], [0xde, 0xad, 0x7f]);
  assert.strictEqual(Object.getPrototypeOf(r.data.raw), Uint8Array.prototype);
  assert.deepEqual(
    r.companions.map((f) => f.path),
    [brp, brp + ".gz"],
  );
  assert.equal(r.source.targetUserId, "synthetic-owner");
  assert.equal(r.source.deviceId, "host-selected-pap");
  assert.equal(opens.length, 1);
  assert.deepEqual(closes, opens);
});
test("Identification.crc retains both JSON/TGT filename candidates without asserting which representation is covered", async () => {
  const { card, opens } = selectedCard([
      ["Identification.crc", Uint8Array.of(9, 8, 7)],
      ["Identification.json", Uint8Array.of(1)],
      ["Identification.tgt", Uint8Array.of(2)],
    ]),
    r = await card.checksum("Identification.crc");
  assert.deepEqual(r.file.checksumCandidates, [
    "Identification.json",
    "Identification.tgt",
  ]);
  assert.deepEqual(
    r.companions.map((f) => f.path),
    ["Identification.json", "Identification.tgt"],
  );
  assert.deepEqual(opens, ["Identification.crc"]);
  assert.equal(r.data.verification, "unverified-vendor-format");
});
test("checksum budget/unsupported paths fail before opening;forced checksum cleanup keeps the path fenced", async () => {
  const bytes = Uint8Array.of(1, 2, 3),
    a = selectedCard([
      ["STR.crc", bytes],
      [brp, numericDetail()],
    ]);
  await assert.rejects(a.card.checksum("STR.crc", { maxBytes: 2 }));
  await assert.rejects(a.card.checksum(brp));
  assert.equal(a.opens.length, 0);
  const b = selectedCard([["STR.crc", bytes]], {
      closeHook: () => ({ forced: true }),
    }),
    r = await b.card.checksum("STR.crc");
  assert.equal(r.close.forced, true);
  assert.equal(r.complete, false);
  await assert.rejects(b.card.checksum("STR.crc"));
  assert.equal(b.opens.length, 1);
});
test("gzip compressed/decoded/ratio budgets close the owner and never yield a partial reading", async () => {
  for (const limits of [
    { maxCompressedBytes: reference.length - 1 },
    { maxDecodedBytes: golden.decodedBytes - 1 },
    { maxExpansionRatio: 1 },
  ]) {
    let closes = 0;
    const c = connection(reference, {
      gzip: limits,
      open: () => ({
        input: reference,
        close: () => {
          closes++;
        },
      }),
    });
    await assert.rejects(c.ready, (e) => e.code === "capacity");
    await c.close();
    assert.equal(closes, 1);
  }
  const c = connection(reference, {
    parser: { maxFileBytes: golden.decodedBytes - 1 },
  });
  await assert.rejects(c.ready, (e) => e.code === "capacity");
  await c.close();
});
test("gzip bad header,CRC,trailer,size,truncation,trailing data and nonempty concatenation reject without decoded data", async () => {
  const crc = reference.slice();
  crc[crc.length - 8] ^= 1;
  const size = reference.slice();
  new DataView(size.buffer).setUint32(
    size.length - 4,
    golden.decodedBytes - 1,
    true,
  );
  const magic = reference.slice();
  magic[0] = 0;
  const flags = reference.slice();
  flags[3] |= 0x80;
  for (const raw of [
    crc,
    size,
    magic,
    flags,
    reference.slice(0, -4),
    new Uint8Array([...reference, 0]),
    new Uint8Array([...reference, ...reference]),
  ]) {
    let closes = 0;
    const c = connection(raw, {
      open: () => ({
        input: raw,
        close: () => {
          closes++;
        },
      }),
    });
    await assert.rejects(
      c.ready,
      (e) => e.code === "format" || e.code === "capacity",
    );
    await c.close();
    assert.equal(closes, 1);
  }
});
test("optional gzip header CRC is validated by the platform without stripping original filename/header bytes", async () => {
  const raw = new Uint8Array(
      readFileSync(
        new URL("./fixtures/resmed-reference-hcrc.edf.gz", import.meta.url),
      ),
    ),
    end = raw.indexOf(0, 10) + 1,
    c = connection(raw);
  await c.ready;
  try {
    assert.equal(c.container().metadata.header[3] & 2, 2);
    assert.equal(c.container().metadata.integrity.crc32, golden.crc32);
    assert.deepEqual(c.container().raw, raw);
  } finally {
    await c.close();
  }
  const broken = raw.slice();
  broken[end] ^= 1;
  const bad = connection(broken);
  await assert.rejects(bad.ready, (e) => e.code === "format");
  await bad.close();
});
test("gzip huge declared expansion rejects before allocating output or reading any EDF payload", async () => {
  const raw = reference.slice();
  new DataView(raw.buffer).setUint32(raw.length - 4, 0xffffffff, true);
  const c = connection(raw);
  await assert.rejects(c.ready, (e) => e.code === "capacity");
  await c.close();
});
test("gzip absence of a platform inflater reports unsupported and still acknowledges the selected owner", async () => {
  const native = globalThis.DecompressionStream;
  let closes = 0;
  try {
    globalThis.DecompressionStream = undefined;
    const c = connection(reference, {
      open: () => ({
        input: reference,
        close: () => {
          closes++;
        },
      }),
    });
    await assert.rejects(c.ready, (e) => e.code === "unsupported");
    await c.close();
    assert.equal(closes, 1);
  } finally {
    globalThis.DecompressionStream = native;
  }
});
test("gzip options are snapshotted before common setup and cannot be relaxed or retargeted later", async () => {
  const gzipOptions = { maxDecodedBytes: golden.decodedBytes },
    d = createHealthApi({
      p: resmedEdfDevice(
        "BRP",
        [{ role: "flow", label: "Flow", signalIndex: 0 }],
        { source, gzip: gzipOptions, open: () => ({ input: reference }) },
      ),
    }).device("p");
  gzipOptions.maxDecodedBytes = 1;
  await d.start(undefined);
  try {
    assert.equal(
      (await d.getRespiration()).raw.container.decodedBytes,
      golden.decodedBytes,
    );
  } finally {
    await d.disconnect();
  }
});
test("abort during compressed input preparation closes exactly once before the EDF parser can run", async () => {
  const life = new AbortController();
  let closes = 0;
  const c = connectEdf(
    undefined,
    {
      source,
      gzip: {},
      open: () => ({
        input: {
          size: reference.length,
          read: async () => {
            life.abort();
            return reference.slice();
          },
        },
        close: () => {
          closes++;
        },
      }),
    },
    life.signal,
  );
  await assert.rejects(c.ready, (e) => e.code === "aborted");
  await c.close();
  assert.equal(closes, 1);
});
test("all-gzip session evidence preserves wrappers once per source and partitions native annotations through the same owner", async () => {
  const entries = [
      ["STR.edf.gz", gzip(sessionStr())],
      [brp + ".gz", gzip(numericDetail())],
      [pld + ".gz", gzip(numericDetail({ time: "15.10.00", duration: 120 }))],
      [eve + ".gz", gzip(eventDetail())],
    ],
    { card, opens, closes } = selectedCard(entries),
    r = await card.sessions({ ...sessionOptions, strPath: "STR.edf.gz" });
  assert.equal(r.allFilesAssociated, true);
  assert.equal(r.str.container.metadata.kind, "gzip");
  assert.ok(r.str.container.raw instanceof Uint8Array);
  assert.equal(r.str.records[0].raw.container.kind, "gzip");
  assert.ok(r.files.every((f) => f.container.metadata.kind === "gzip"));
  assert.equal(
    r.files.find((f) => f.file.kind === "EVE").status,
    "partitioned",
  );
  assert.equal(
    r.files.find((f) => f.file.kind === "EVE").records[0].container.kind,
    "gzip",
  );
  assert.ok(
    r.counts.nativeBytes > entries.reduce((n, [, b]) => n + b.length, 0),
  );
  assert.deepEqual(opens, closes);
});
test("plain and gzip copies remain separate session sources and overlapping same-family recordings block an all-associated claim", async () => {
  const { card } = selectedCard([
      ["STR.edf", sessionStr()],
      [brp, numericDetail()],
      [brp + ".gz", gzip(numericDetail())],
    ]),
    r = await card.sessions(sessionOptions);
  assert.equal(r.files.length, 2);
  assert.equal(r.recordingOverlaps.length, 1);
  assert.equal(r.allFilesAssociated, false);
  assert.deepEqual(
    r.files.map((f) => f.container.metadata.kind),
    ["plain", "gzip"],
  );
});
test("gzip preparation obeys session-wide native byte limits and never opens the next source after failed integrity", async () => {
  const broken = gzip(numericDetail());
  broken[broken.length - 8] ^= 1;
  const { card, opens, closes } = selectedCard([
    ["STR.edf.gz", gzip(sessionStr())],
    [brp + ".gz", broken],
    [pld + ".gz", gzip(numericDetail({ time: "15.10.00" }))],
  ]);
  await assert.rejects(
    card.sessions({
      ...sessionOptions,
      strPath: "STR.edf.gz",
      paths: [brp + ".gz", pld + ".gz"],
    }),
  );
  assert.ok(!opens.includes(pld + ".gz"));
  assert.deepEqual(opens, closes);
  const b = selectedCard([["STR.edf.gz", gzip(sessionStr())]]);
  await assert.rejects(
    b.card.sessions({
      ...sessionOptions,
      strPath: "STR.edf.gz",
      maxNativeBytes: 512,
    }),
    (e) => e.code === "capacity",
  );
  assert.deepEqual(b.opens, b.closes);
});
