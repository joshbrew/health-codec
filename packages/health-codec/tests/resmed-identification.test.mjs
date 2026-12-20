import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  readResmedIdentification,
  resmedIdentificationDevice,
  createResmedCard,
} from "../dist/files/resmed.js";
import { connectEdf } from "../dist/files/edf-device.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  identificationSource as source,
  identificationJson,
  identificationTgt,
  identificationBytes,
  identificationFile,
} from "./fixtures/resmed-identification.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));

test("an opener that synchronously aborts before returning a late handle stays leased and closes that handle once", async () => {
  const ac = new AbortController(),
    b = identificationBytes();
  let resolve,
    closes = 0,
    reads = 0,
    opens = 0;
  const card = createResmedCard(
    [
      {
        path: "Identification.json",
        size: b.length,
        open: () => {
          opens++;
          ac.abort();
          return new Promise((r) => (resolve = r));
        },
      },
    ],
    { source },
  );
  await assert.rejects(
    card.identification(undefined, {
      signal: ac.signal,
      timeoutMs: 100,
      closeTimeoutMs: 5,
    }),
  );
  await assert.rejects(
    card.identification(undefined, { timeoutMs: 5, closeTimeoutMs: 5 }),
  );
  assert.equal(opens, 1);
  resolve({
    input: {
      size: b.length,
      async read() {
        reads++;
        return b;
      },
    },
    close: () => {
      closes++;
    },
  });
  await tick();
  await tick();
  assert.equal(closes, 1);
  assert.equal(reads, 0);
});

test("JSON retains full source/BOM/unknown fields/lexical numeric text and exact reported strings without model inference", () => {
  const r = readResmedIdentification("json", identificationJson);
  assert.equal(r.sourceText, identificationJson);
  assert.deepEqual(r.raw, identificationBytes());
  assert.equal(r.format, "json");
  assert.equal(r.recognized, true);
  assert.equal(r.reported.serialNumber.value, "00001234");
  assert.equal(r.reported.productCode.value, "039000");
  assert.equal(r.reported.productName.value, "AirSense 11 AutoSet");
  assert.equal(r.product.Unknown.counter, 9007199254740993n);
  assert.equal(r.product.Unknown.decimal, 1.23);
  assert.ok(r.sourceText.includes("1.2300"));
  assert.equal(r.identity, "reported-file-fields-not-authenticated");
  assert.equal(r.series, undefined);
});
test("known JSON values distinguish missing/wrong-type/empty strings without changing unknown native data", () => {
  for (const value of [0, 123, null, false, [], {}]) {
    const r = readResmedIdentification(
      "json",
      JSON.stringify({
        FlowGenerator: {
          IdentificationProfiles: {
            Product: { SerialNumber: value, ProductName: "" },
          },
        },
      }),
    );
    assert.equal(r.reported.serialNumber.state, "invalid-type");
    assert.equal(r.reported.serialNumber.value, null);
    assert.equal(
      JSON.stringify(r.reported.serialNumber.rawValue),
      JSON.stringify(value),
    );
    assert.equal(r.reported.productCode.state, "absent");
    assert.equal(r.reported.productName.state, "present");
    assert.equal(r.reported.productName.value, "");
  }
});
test("unknown JSON structure stays visible without searching/guessing product fields", () => {
  for (const data of [
    null,
    [],
    { SerialNumber: "root" },
    {
      flowgenerator: {
        IdentificationProfiles: { Product: { SerialNumber: "case" } },
      },
    },
    { FlowGenerator: { IdentificationProfiles: { Product: [] } } },
  ]) {
    const r = readResmedIdentification("json", JSON.stringify(data));
    assert.equal(r.recognized, false);
    assert.equal(r.product, null);
    assert.equal(r.reported.serialNumber.state, "absent");
    assert.equal(JSON.stringify(r.document), JSON.stringify(data));
  }
});
test("bounded JSON rejects duplicate keys,broken UTF8/syntax,shared/detached input and over-budget nesting/values", () => {
  for (const text of ['{"a":1,"a":2}', '{"x":NaN}', "[1,]", '{"x":"\\ud800"}'])
    assert.throws(() => readResmedIdentification("json", text));
  assert.throws(() => readResmedIdentification("json", Uint8Array.of(255)));
  assert.throws(() =>
    readResmedIdentification("json", "[[[0]]]", { maxDepth: 1 }),
  );
  assert.throws(() =>
    readResmedIdentification("json", '{"a":1,"b":2}', { maxValues: 2 }),
  );
  assert.throws(() =>
    readResmedIdentification("json", "null", { maxBytes: 3 }),
  );
  if (typeof SharedArrayBuffer !== "undefined")
    assert.throws(() =>
      readResmedIdentification(
        "json",
        new Uint8Array(new SharedArrayBuffer(4)),
      ),
    );
  const b = identificationBytes();
  structuredClone(b, { transfer: [b.buffer] });
  assert.throws(() => readResmedIdentification("json", b));
});
test("TGT preserves ordered raw lines,endings,unknown fields and duplicates with explicit last-wins map", () => {
  const r = readResmedIdentification("tgt", identificationTgt);
  assert.equal(r.sourceText, identificationTgt);
  assert.equal(r.reported.serialNumber.value, "THIRD");
  assert.equal(r.reported.productCode.value, "039000");
  assert.equal(r.reported.productName.value, "S9_(AutoSet)");
  assert.deepEqual(r.duplicateKeys, ["SRN"]);
  assert.equal(r.entries.filter((e) => e.key === "SRN").length, 3);
  assert.equal(r.fields.EXTRA, "untouched");
  assert.equal(r.fields.empty, "");
  assert.equal(r.lines[0].text, "  #SRN 00001234");
  assert.equal(r.lines[0].ending, "crlf");
  assert.equal(r.lines[1].ending, "lf");
  assert.equal(r.lines[2].ending, "cr");
  assert.equal(r.lines.at(-1).kind, "blank");
  assert.equal(
    r.lines.find((l) => l.kind === "unrecognized").text,
    "not an instruction to run",
  );
});
test("TGT case/separator/empty/native spacing semantics remain explicit without S9/parenthesis/name normalization", () => {
  const r = readResmedIdentification(
    "tgt",
    "#srn lower\n#SRN  two spaces\n#PNA Other_Model_(X)\n#PCD\n#BAD\tvalue\n#UNKNOWN text  kept  ",
  );
  assert.equal(r.fields.srn, "lower");
  assert.equal(r.reported.serialNumber.value, " two spaces");
  assert.equal(r.reported.productName.value, "Other_Model_(X)");
  assert.equal(r.reported.productCode.value, "");
  assert.equal(r.lines[4].kind, "unrecognized");
  assert.equal(r.fields.UNKNOWN, "text  kept");
  assert.equal(r.lines.at(-1).ending, "none");
  assert.equal(
    readResmedIdentification("tgt", "note\n#UNKNOWN data").recognized,
    false,
  );
});
test("metadata keys cannot modify prototypes and TGT line/size/options budgets fail before unbounded allocation", () => {
  const r = readResmedIdentification(
    "tgt",
    "#__proto__ native\n#constructor kept",
  );
  assert.equal(Object.getPrototypeOf(r.fields), null);
  assert.equal(r.fields.__proto__, "native");
  assert.equal(r.fields.constructor, "kept");
  assert.equal({}.native, undefined);
  for (const options of [
    { maxLines: 1 },
    { maxLineBytes: 3 },
    { maxBytes: 1 },
    { maxValues: 0 },
    { maxDepth: 129 },
    { maxLines: 131073 },
  ])
    assert.throws(() =>
      readResmedIdentification("tgt", "#SRN 1\n#PCD 2", options),
    );
  assert.throws(() => readResmedIdentification("auto", identificationBytes()));
});
test("standalone bytes are snapshotted once and later caller mutation cannot change reported/raw data", () => {
  const b = identificationBytes(),
    r = readResmedIdentification("json", b);
  b.fill(0);
  assert.deepEqual(r.raw, identificationBytes());
  assert.equal(r.reported.serialNumber.value, "00001234");
});
test("card default prefers JSON and never opens TGT as a silent fallback", async () => {
  const j = identificationFile(),
    t = identificationFile("Identification.tgt", identificationTgt),
    card = createResmedCard([t.file, j.file], { source });
  assert.deepEqual(j.counts(), { opens: 0, closes: 0, reads: 0 });
  const r = await card.identification();
  assert.equal(r.data.format, "json");
  assert.equal(r.file.path, "Identification.json");
  assert.equal(r.complete, true);
  assert.equal(r.close.forced, false);
  assert.equal(r.source.deviceId, "host-selected-pap");
  assert.equal(
    r.source.connectionId,
    JSON.stringify(["selected-card", "Identification.json"]),
  );
  assert.deepEqual(j.counts(), { opens: 1, closes: 1, reads: 1 });
  assert.equal(t.counts().opens, 0);
  const explicit = await card.identification("Identification.tgt");
  assert.equal(explicit.data.format, "tgt");
  assert.equal(t.counts().opens, 1);
});
test("malformed/empty preferred JSON does not select stale TGT and failed parsing closes its file", async () => {
  const t = identificationFile("Identification.tgt", identificationTgt);
  for (const text of ["{broken", ""]) {
    const j = identificationFile("Identification.json", text),
      card = createResmedCard([j.file, t.file], { source });
    await assert.rejects(card.identification());
    assert.equal(t.counts().opens, 0);
    assert.equal(j.counts().opens, text ? 1 : 0);
    assert.equal(j.counts().closes, text ? 1 : 0);
  }
});
test("explicit path/kind/default-missing/pre-abort/size cap reject before opening and never read signal data", async () => {
  const j = identificationFile(),
    edf = identificationFile("DATALOG/20261001_000000_BRP.edf"),
    card = createResmedCard([j.file, edf.file], { source });
  await assert.rejects(card.identification("DATALOG/20261001_000000_BRP.edf"));
  await assert.rejects(
    card.identification(undefined, { signal: AbortSignal.abort() }),
  );
  await assert.rejects(card.identification(undefined, { maxBytes: 10 }));
  await assert.rejects(createResmedCard([], { source }).identification());
  assert.equal(j.counts().opens, 0);
  assert.equal(edf.counts().opens, 0);
});
test("card identity reading uses indexed size pin and acknowledged cleanup, allowing only a clean retry", async () => {
  const j = identificationFile(),
    card = createResmedCard([{ ...j.file, size: j.file.size + 1 }], { source });
  await assert.rejects(card.identification());
  assert.equal(j.counts().closes, 1);
  assert.equal(
    (await createResmedCard([j.file], { source }).identification()).complete,
    true,
  );
});
test("same-file lease excludes competing identity reads and releases after acknowledged close", async () => {
  let resolve,
    opens = 0,
    closes = 0;
  const b = identificationBytes(),
    card = createResmedCard(
      [
        {
          path: "Identification.json",
          size: b.length,
          open: () => {
            opens++;
            return new Promise((r) => (resolve = r));
          },
        },
      ],
      { source },
    );
  const first = card.identification();
  await tick();
  await assert.rejects(card.identification());
  assert.equal(opens, 1);
  resolve({
    input: b,
    close: () => {
      closes++;
    },
  });
  assert.equal((await first).complete, true);
  assert.equal(closes, 1);
});
test("late opening after identity deadline is closed once on arrival and remains leased until cleanup", async () => {
  let resolve,
    closes = 0,
    reads = 0;
  const b = identificationBytes(),
    card = createResmedCard(
      [
        {
          path: "Identification.json",
          size: b.length,
          open: () => new Promise((r) => (resolve = r)),
        },
      ],
      { source },
    );
  await assert.rejects(
    card.identification(undefined, { timeoutMs: 5, closeTimeoutMs: 5 }),
  );
  await assert.rejects(card.identification());
  resolve({
    input: {
      size: b.length,
      async read() {
        reads++;
        return b;
      },
    },
    close: () => {
      closes++;
    },
  });
  await tick();
  await tick();
  assert.equal(closes, 1);
  assert.equal(reads, 0);
});
test("forced/rejected cleanup remains quarantined and common profile cannot publish unacknowledged data", async () => {
  for (const close of [
    () => ({ forced: true }),
    () => {
      throw Error("private");
    },
  ]) {
    const b = identificationBytes(),
      card = createResmedCard(
        [
          {
            path: "Identification.json",
            size: b.length,
            open: () => ({ input: b, close }),
          },
        ],
        { source },
      );
    const r = await card.identification();
    assert.equal(r.complete, false);
    assert.equal(r.close.forced, true);
    await assert.rejects(card.identification());
  }
  const d = createHealthApi({
    p: resmedIdentificationDevice("json", {
      source,
      open: () => ({
        input: identificationBytes(),
        close: () => ({ forced: true }),
      }),
    }),
  }).device("p");
  await assert.rejects(d.start(undefined));
  assert.throws(() => d.api.connection());
  await d.disconnect();
});
test("finite common profile loads/closes once,keeps exact source/native data and adds no metric or model inference", async () => {
  const j = identificationFile(),
    d = createHealthApi({
      p: resmedIdentificationDevice("json", { source, open: j.file.open }),
    }).device("p");
  await d.start(undefined);
  try {
    assert.equal(j.counts().closes, 1);
    const r = await d.getProfile();
    assert.equal(r.data.profile.reported.serialNumber.value, "00001234");
    assert.strictEqual(r.data.profile, r.raw.data);
    assert.strictEqual(d.api.connection().metadata(), r.raw.data);
    assert.equal(r.raw.source.deviceId, "host-selected-pap");
    assert.equal(r.raw.complete, true);
    assert.equal((await d.getSleep()).status, "unsupported");
    let n = 0;
    for await (const _ of d.stream("profile")) n++;
    assert.equal(n, 1);
    await d.getProfile();
    assert.equal(j.counts().opens, 1);
  } finally {
    await d.disconnect();
  }
});
test("card common identification pins opener/source,exact file and independent profile path before start", async () => {
  const j = identificationFile(),
    s = { ...source },
    card = createResmedCard([j.file], { source: s }),
    definition = card.identificationDevice();
  j.file.open = () => {
    throw Error("changed");
  };
  s.targetUserId = "changed";
  const d = createHealthApi({ p: definition }).device("p");
  await d.start(undefined);
  try {
    const r = await d.getProfile();
    assert.equal(r.raw.source.targetUserId, "synthetic-owner");
    assert.equal(
      r.raw.source.connectionId,
      JSON.stringify(["selected-card", "Identification.json"]),
    );
    assert.equal(r.raw.data.reported.serialNumber.value, "00001234");
  } finally {
    await d.disconnect();
  }
});
test("range-source read abort/deadline never exposes parsed identity and closes or quarantines late work", async () => {
  for (const mode of ["abort", "deadline"]) {
    let closes = 0,
      readResolve;
    const b = identificationBytes(),
      ac = new AbortController(),
      card = createResmedCard(
        [
          {
            path: "Identification.json",
            size: b.length,
            open: () => ({
              input: {
                size: b.length,
                read: () => new Promise((r) => (readResolve = r)),
              },
              close: () => {
                closes++;
              },
            }),
          },
        ],
        { source },
      );
    const pending = card.identification(undefined, {
      signal: ac.signal,
      timeoutMs: mode === "deadline" ? 5 : 100,
      closeTimeoutMs: 5,
    });
    await tick();
    if (mode === "abort") ac.abort();
    await assert.rejects(pending);
    await assert.rejects(card.identification());
    readResolve(b);
    await tick();
    await tick();
    assert.equal(closes, 1);
  }
});
test("canonical EDF owner honors forced native receipts after sharing its lifecycle with metadata readers", async () => {
  const b = new Uint8Array(
    readFileSync(new URL("./fixtures/reference.edf", import.meta.url)),
  );
  let closes = 0;
  const c = connectEdf(
    undefined,
    {
      source,
      open: () => ({
        input: b,
        close: () => {
          closes++;
          return { forced: true };
        },
      }),
    },
    new AbortController().signal,
  );
  await c.ready;
  assert.equal(c.metadata().format, "edf");
  assert.equal((await c.close()).forced, true);
  assert.equal(closes, 1);
});
test("known fields use only exact reference paths/keys; unknown JSON integers remain lossless on the full native document", () => {
  const r = readResmedIdentification(
    "json",
    '{"FlowGenerator":{"IdentificationProfiles":{"Product":{"SerialNumber":"S","Other":123456789012345678901234567890}}},"__proto__":{"unchanged":true}}',
  );
  assert.equal(r.product.Other, 123456789012345678901234567890n);
  assert.equal(Object.getPrototypeOf(r.document), null);
  assert.equal(r.reported.serialNumber.value, "S");
  assert.equal(r.reported.productName.state, "absent");
  assert.equal({}.unchanged, undefined);
});
