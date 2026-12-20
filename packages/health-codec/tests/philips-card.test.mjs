import test from "node:test";
import assert from "node:assert/strict";
import {
  readPhilipsProperties,
  loadPhilipsProperties,
  philipsPropertiesDevice,
  createPhilipsCard,
  philipsPrs1Device,
  connectPhilipsPrs1,
} from "../dist/files/philips-pap.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  prs1Source as source,
  prs1Bytes as bytes,
  prs1Vectors as vectors,
} from "./fixtures/philips-prs1.mjs";
import {
  philipsPropertyText as text,
  philipsPropertyBytes as propertyBytes,
} from "./fixtures/philips-properties.mjs";
const signal = () => new AbortController().signal;
const tick = () => new Promise((r) => setTimeout(r, 0));
const file = (path, input, close, overrides = {}) => ({
  path,
  size: input.length,
  open: () => ({ input, close }),
  ...overrides,
});
const card = (files, options = {}) =>
  createPhilipsCard(files, { source, ...options });
test("properties preserve UTF8 BOM/endings,all18 aliases,unknown keys and exact identifiers with no model/date inference", () => {
  const r = readPhilipsProperties(text);
  assert.deepEqual(r.raw, propertyBytes());
  assert.equal(r.sourceText, text);
  assert.deepEqual(
    r.lines.slice(0, 4).map((l) => l.ending),
    ["crlf", "lf", "cr", "lf"],
  );
  assert.deepEqual(
    r.entries.slice(0, 18).map((e) => e.canonicalKey),
    [
      "SerialNumber",
      "ModelNumber",
      "ProductType",
      "DataFormat",
      "DataFormatVersion",
      "Family",
      "FamilyVersion",
      "SoftwareVersion",
      "FirstDate",
      "LastDate",
      "BasicKey",
      "DetailsKey",
      "ErrorKey",
      "PatientFolderNum",
      "PatientFileNum",
      "EquipFileNum",
      "DFileNum",
      "ValidCheck",
    ],
  );
  assert.equal(r.fields.Family, "xPAP");
  assert.equal(r.reported.family.number, 0);
  assert.equal(r.reported.familyVersion.number, 6);
  assert.equal(r.reported.modelNumber.value, "000X-test");
  assert.equal(r.fields.__proto__, "native-text");
  assert.equal(Object.getPrototypeOf(r.fields), null);
  assert.equal(r.fields.unknown, "  untouched  ");
  assert.equal(r.fields.FirstDate, "raw-first");
  assert.equal(r.syntaxComplete, true);
  assert.equal(r.identity, "reported-file-fields-not-authenticated");
  assert.equal(r.reported.serialNumber.state, "single");
});
test("canonical alias collisions and repeated identities never hide conflicting raw declarations", () => {
  const r = readPhilipsProperties(
    "SN=one\nSerialNumber=two\nMN=001\nModelNumber=001\nF=Ventilator\nFV=256\n",
  );
  assert.deepEqual(r.duplicateKeys, ["SerialNumber", "ModelNumber"]);
  assert.equal(r.fields.SerialNumber, "two");
  assert.equal(r.reported.serialNumber.state, "conflicting");
  assert.equal(r.reported.serialNumber.value, null);
  assert.deepEqual(r.reported.serialNumber.values, ["one", "two"]);
  assert.deepEqual(r.reported.serialNumber.entryIndices, [0, 1]);
  assert.equal(r.reported.modelNumber.state, "repeated-identical");
  assert.equal(r.reported.modelNumber.value, "001");
  assert.equal(r.reported.family.number, 3);
  assert.equal(r.reported.familyVersion.number, null);
  assert.equal(readPhilipsProperties("F= 0\n").reported.family.number, null);
  assert.equal(
    readPhilipsProperties("F=xPAP\nF=0\n").reported.family.number,
    null,
  );
  assert.equal(
    readPhilipsProperties("sn=lower\n").reported.serialNumber.state,
    "absent",
  );
});
test("first malformed or blank line stops accepted properties;remaining raw lines are retained without identity promotion", () => {
  for (const bad of ["not-a-pair", "two=equals=signs", ""]) {
    const r = readPhilipsProperties(
      "SN=first\n" + bad + "\r\nSN=after\nMN=after",
    );
    assert.equal(r.stoppedAtLine, 2);
    assert.equal(r.syntaxComplete, false);
    assert.equal(r.entries.length, 1);
    assert.equal(r.lines[1].kind, "malformed");
    assert.equal(r.lines[2].kind, "unparsed");
    assert.equal(r.reported.serialNumber.value, "first");
    assert.equal(r.reported.modelNumber.value, null);
  }
  assert.equal(readPhilipsProperties("SN=\n").reported.serialNumber.value, "");
  assert.equal(readPhilipsProperties("SN=one").lines[0].ending, "none");
});
test("properties snapshot Buffer/bytes,strictly reject invalid UTF8 and keep metadata independent of raw mutation", () => {
  const b = Buffer.from("SN=stable\n"),
    r = readPhilipsProperties(b);
  b.fill(0);
  r.raw.fill(0);
  assert.equal(r.sourceText, "SN=stable\n");
  assert.equal(r.reported.serialNumber.value, "stable");
  assert.equal(r.raw.constructor, Uint8Array);
  assert.throws(() => readPhilipsProperties(new Uint8Array([0xc3, 0x28])), {
    code: "format",
  });
  assert.throws(() => readPhilipsProperties(""), { code: "format" });
  assert.throws(
    () => readPhilipsProperties(new Uint8Array(new SharedArrayBuffer(10))),
    { code: "input" },
  );
});
test("properties bounds cover full physical suffix and reject oversized files before range IO", async () => {
  assert.throws(() => readPhilipsProperties("SN=123", { maxBytes: 5 }), {
    code: "capacity",
  });
  assert.throws(() => readPhilipsProperties("SN=123", { maxLineBytes: 5 }), {
    code: "capacity",
  });
  assert.throws(() => readPhilipsProperties("bad\na=b\nc=d", { maxLines: 2 }), {
    code: "capacity",
  });
  assert.throws(
    () => readPhilipsProperties("bad\na=long", { maxLineBytes: 4 }),
    { code: "capacity" },
  );
  for (const options of [
    { maxBytes: 0 },
    { maxLines: 131073 },
    { maxLineBytes: 1048577 },
  ])
    assert.throws(() => readPhilipsProperties(text, options), {
      code: "input",
    });
  let reads = 0,
    closes = 0;
  await assert.rejects(
    loadPhilipsProperties(
      undefined,
      {
        source,
        maxBytes: 5,
        open: () => ({
          input: {
            size: 10,
            read: async () => {
              reads++;
              return new Uint8Array(10);
            },
          },
          close() {
            closes++;
          },
        }),
      },
      signal(),
    ),
    { code: "input" },
  );
  assert.equal(reads, 0);
  assert.equal(closes, 1);
});
test("one-shot range read completes only after acknowledged native close and preserves source assignment", async () => {
  const input = propertyBytes();
  let reads = 0,
    closes = 0,
    ack;
  const pending = loadPhilipsProperties(
    undefined,
    {
      source,
      open: () => ({
        input: {
          size: input.length,
          read: async (at, n) => {
            reads++;
            assert.equal(at, 0);
            assert.equal(n, input.length);
            return Buffer.from(input);
          },
        },
        close: () =>
          new Promise((r) => {
            closes++;
            ack = r;
          }),
      }),
    },
    signal(),
  );
  await tick();
  let done = false;
  pending.then(() => (done = true));
  await tick();
  assert.equal(done, false);
  ack();
  const r = await pending;
  assert.equal(r.complete, true);
  assert.equal(reads, 1);
  assert.equal(closes, 1);
  assert.equal(r.data.raw.constructor, Uint8Array);
  assert.equal(r.source.deviceId, source.deviceId);
  assert.equal(r.source.targetUserId, source.targetUserId);
});
test("finite common properties profile shares native reading and refuses malformed or forced-cleanup readiness", async () => {
  const api = createHealthApi({
    good: philipsPropertiesDevice({
      source,
      open: () => ({ input: propertyBytes() }),
    }),
    bad: philipsPropertiesDevice({
      source,
      open: () => ({ input: new TextEncoder().encode("SN=ok\nbad\n") }),
    }),
    forced: philipsPropertiesDevice({
      source,
      open: () => ({ input: propertyBytes(), close: () => ({ forced: true }) }),
    }),
  });
  const d = api.device("good");
  await d.start(undefined);
  const r = await d.getProfile();
  assert.equal(r.status, "ok");
  assert.equal(r.data.profile.reported.serialNumber.value, "synthetic-001");
  assert.equal(r.raw.complete, true);
  assert.equal(d.api.connection().metadata(), r.raw.data);
  await d.disconnect();
  for (const id of ["bad", "forced"]) {
    const d = api.device(id);
    await assert.rejects(d.start(undefined));
    await d.disconnect();
  }
});
test("native callback errors are sanitized and do not leak filenames or property text", async () => {
  const secret = "synthetic-private-path";
  await assert.rejects(
    loadPhilipsProperties(
      undefined,
      {
        source,
        open: () => ({
          input: {
            size: 5,
            read: async () => {
              throw new Error(secret);
            },
          },
        }),
      },
      signal(),
    ),
    (e) => !e.message.includes(secret) && e.code === "source-error",
  );
});
test("card index is lazy,explicit-root,multi-machine and preserves unknown/encrypted/backup candidates", () => {
  let opens = 0;
  const input = propertyBytes();
  const paths = [
    "SD/P-SERIES/A/PROP.TXT",
    "SD/P-SERIES/A/PROP.BAK",
    "SD/P-SERIES/A/P0/00000010.001",
    "SD/P-SERIES/A/P1/00000010.005",
    "SD/P-SERIES/B/PROP.BIN",
    "SD/P-SERIES/B/p0/00000010.B01",
    "SD/other.dat",
  ];
  const c = card(
    paths.map((path) =>
      file(path, input, undefined, {
        open: () => {
          opens++;
          return { input };
        },
      }),
    ),
    { rootPrefix: "SD" },
  );
  assert.equal(opens, 0);
  assert.equal(c.machines.length, 2);
  assert.equal(c.totalBytes, input.length * paths.length);
  assert.deepEqual(
    c.inventory.find((f) => f.path.endsWith("PROP.TXT")).backupCandidates,
    ["P-SERIES/A/PROP.BAK"],
  );
  assert.equal(
    c.inventory.find((f) => f.path.endsWith(".B01")).kind,
    "encrypted-chunks",
  );
  assert.equal(c.inventory.find((f) => f.path.endsWith(".B01")).extension, 1);
  assert.equal(
    c.inventory.find((f) => f.path.endsWith(".BIN")).kind,
    "properties-encrypted",
  );
  assert.equal(c.machines[0].association, "same-selected-directory-only");
  assert.equal(c.machines[0].recordings.length, 2);
});
test("unsafe/duplicate paths and file/count/byte budgets reject without opening any file", () => {
  for (const path of [
    "../PROP.TXT",
    "/PROP.TXT",
    "C:/PROP.TXT",
    "x\\PROP.TXT",
    "x//PROP.TXT",
    "x./PROP.TXT",
    "x /PROP.TXT",
    "x/./PROP.TXT",
    "x\u0000/PROP.TXT",
  ])
    assert.throws(() => card([file(path, propertyBytes())]));
  assert.throws(
    () =>
      card([
        file("PROP.TXT", propertyBytes()),
        file("prop.txt", propertyBytes()),
      ]),
    { code: "input" },
  );
  assert.throws(
    () => card([file("PROP.TXT", propertyBytes())], { rootPrefix: "missing" }),
    { code: "input" },
  );
  assert.throws(
    () => card([file("PROP.TXT", propertyBytes())], { maxTotalBytes: 1 }),
    { code: "capacity" },
  );
  assert.throws(
    () => card([file("PROP.TXT", propertyBytes())], { maxFileBytes: 1 }),
    { code: "input" },
  );
  assert.throws(
    () =>
      card(
        [file("PROP.TXT", propertyBytes()), file("PROP.BAK", propertyBytes())],
        { maxFiles: 1 },
      ),
    { code: "capacity" },
  );
});
test("selected properties never use backup/encrypted fallback or unselected paths", async () => {
  let opens = 0;
  const c = card([
    file("PROP.TXT", new Uint8Array()),
    file("PROP.BAK", propertyBytes(), undefined, {
      open() {
        opens++;
        return { input: propertyBytes() };
      },
    }),
    file("PROP.BIN", propertyBytes()),
  ]);
  await assert.rejects(c.properties("PROP.TXT"));
  await assert.rejects(c.properties("PROP.BIN"), { code: "unsupported" });
  await assert.rejects(c.properties("elsewhere/PROP.BAK"));
  assert.equal(opens, 0);
  const r = await c.properties("PROP.BAK");
  assert.equal(r.complete, true);
  assert.equal(opens, 1);
  assert.equal(r.source.deviceId, source.deviceId);
  assert.equal(r.file.path, "PROP.BAK");
});
test("card header inspection reads no payload,does not infer filename radix,and closes before return", async () => {
  const input = bytes("normal3");
  let readBytes = 0,
    closes = 0;
  const path = "P-SERIES/A/P0/00000010.001";
  const c = card([
    file(path, input, undefined, {
      open: () => ({
        input: {
          size: input.length,
          read: async (at, n) => {
            readBytes += n;
            return input.slice(at, at + n);
          },
        },
        close() {
          closes++;
        },
      }),
    }),
  ]);
  const a = await c.inspect(path);
  assert.equal(a.filenameFirstSession, "unresolved");
  assert.equal(a.filenameRadix, null);
  assert.equal(readBytes, vectors.normal3.headerBytes);
  assert.equal(a.metadata.verifiedChunks, 0);
  assert.equal(closes, 1);
  const b = await c.inspect(path, { filenameRadix: 16 });
  assert.equal(b.filenameFirstSession, "different-numeric-value");
  assert.equal(b.metadata.firstHeader.sessionId, vectors.normal3.sessionId);
  assert.equal(b.source.deviceId, source.deviceId);
});
test("card chunk getter pins extension and original open callback while preserving literal native hints and raw body", async () => {
  const input = bytes("normal3"),
    path = "P0/00000010.001";
  let opens = 0;
  const host = file(path, input, undefined, {
      open() {
        opens++;
        return { input };
      },
    }),
    c = card([host]);
  host.open = () => {
    throw new Error("changed host");
  };
  const expected = { fileVersion: 3, familyVersion: 6 };
  const definition = c.device(path, { expected });
  expected.familyVersion = 0;
  const d = createHealthApi({ pap: definition }).device("pap");
  await d.start(undefined);
  const r = await d.getProfile();
  assert.equal(r.status, "ok");
  assert.deepEqual(r.data.profile.raw, input);
  assert.equal(r.data.profile.header.extension, 1);
  assert.equal(opens, 1);
  assert.equal(r.raw.source.deviceId, source.deviceId);
  assert.equal(r.raw.source.targetUserId, source.targetUserId);
  assert.equal(
    r.raw.source.connectionId,
    JSON.stringify([source.connectionId, path]),
  );
  await d.disconnect();
  assert.throws(() => c.device(path, { expected: { extension: 2 } }), {
    code: "input",
  });
  assert.throws(() => c.device(path, { expected: { extension: undefined } }), {
    code: "input",
  });
  const encrypted = card([file("P0/00000010.B01", input)]);
  assert.throws(() => encrypted.device("P0/00000010.B01"), {
    code: "unsupported",
  });
});
test("header/filename extension mismatches fail rather than silently changing a selected recording", async () => {
  let closes = 0;
  const c = card([file("P0/00000010.002", bytes("normal3"), () => closes++)]);
  await assert.rejects(c.inspect("P0/00000010.002"), { code: "format" });
  assert.equal(closes, 1);
});
test("same-file leases reject concurrent opens and release only after acknowledged close", async () => {
  const input = propertyBytes();
  let release,
    opens = 0;
  const c = card([
    file("PROP.TXT", input, undefined, {
      open() {
        opens++;
        return { input, close: () => new Promise((r) => (release = r)) };
      },
    }),
  ]);
  const first = c.properties("PROP.TXT");
  await tick();
  await assert.rejects(c.properties("PROP.TXT"));
  assert.equal(opens, 1);
  release();
  await first;
  const next = c.properties("PROP.TXT");
  await tick();
  assert.equal(opens, 2);
  release();
  await next;
});
test("forced cleanup quarantines that path while other selected files stay independently usable", async () => {
  const input = propertyBytes();
  let opens = 0;
  const c = card([
    file("PROP.TXT", input, undefined, {
      open() {
        opens++;
        return { input, close: () => ({ forced: true }) };
      },
    }),
    file("PROP.BAK", input),
  ]);
  const r = await c.properties("PROP.TXT");
  assert.equal(r.complete, false);
  assert.equal(r.close.forced, true);
  await assert.rejects(c.properties("PROP.TXT"));
  assert.equal(opens, 1);
  assert.equal((await c.properties("PROP.BAK")).complete, true);
});
test("abort with late open cleans up exactly once and keeps the path leased until native acknowledgement", async () => {
  const ac = new AbortController();
  let deliver,
    ack,
    opens = 0,
    closes = 0;
  const c = card([
    file("PROP.TXT", propertyBytes(), undefined, {
      open() {
        opens++;
        ac.abort();
        return new Promise((r) => (deliver = r));
      },
    }),
  ]);
  const first = c.properties("PROP.TXT", {
    signal: ac.signal,
    closeTimeoutMs: 20,
  });
  await tick();
  await assert.rejects(c.properties("PROP.TXT"));
  assert.equal(opens, 1);
  deliver({
    input: propertyBytes(),
    close() {
      closes++;
      return new Promise((r) => (ack = r));
    },
  });
  await tick();
  assert.equal(closes, 1);
  ack();
  await assert.rejects(first);
  assert.equal(closes, 1);
});
test("size changes and malformed selectors fail before body IO,with cleanup and no erased boundary values", async () => {
  let closes = 0;
  const c = card([
    file("PROP.TXT", propertyBytes(), () => closes++, { size: 99 }),
  ]);
  await assert.rejects(c.properties("PROP.TXT"), { code: "format" });
  assert.equal(closes, 1);
  let opens = 0;
  const options = {
    source,
    open() {
      opens++;
      return { input: bytes("normal3") };
    },
  };
  const badPins = [
    null,
    [],
    { extension: undefined },
    { unknown: 1 },
    { family: -1 },
    Object.defineProperty({}, "unknown", { value: 1 }),
    { [Symbol("unknown")]: 1 },
  ];
  for (const expected of badPins) {
    assert.throws(() => philipsPrs1Device({ ...options, expected }), {
      code: "input",
    });
    assert.throws(
      () => connectPhilipsPrs1(undefined, { ...options, expected }, signal()),
      { code: "input" },
    );
  }
  assert.equal(opens, 0);
});
test("pre-abort opens nothing and a late range after deadline cannot publish properties", async () => {
  let opens = 0,
    closeCount = 0,
    finish;
  const data = propertyBytes(),
    ac = new AbortController();
  ac.abort();
  const c = card([
    file("PROP.TXT", data, undefined, {
      open() {
        opens++;
        return { input: data };
      },
    }),
    file("P0/00000010.001", bytes("normal3"), undefined, {
      open() {
        opens++;
        return { input: bytes("normal3") };
      },
    }),
  ]);
  await assert.rejects(c.properties("PROP.TXT", { signal: ac.signal }), {
    code: "aborted",
  });
  await assert.rejects(c.inspect("P0/00000010.001", { signal: ac.signal }), {
    code: "aborted",
  });
  assert.equal(opens, 0);
  const late = loadPhilipsProperties(
    undefined,
    {
      source,
      timeoutMs: 10,
      closeTimeoutMs: 10,
      open: () => ({
        input: {
          size: data.length,
          read: () => new Promise((r) => (finish = r)),
        },
        close() {
          closeCount++;
        },
      }),
    },
    signal(),
  );
  await assert.rejects(late, { code: "deadline" });
  assert.equal(closeCount, 0);
  finish(data);
  await tick();
  await tick();
  assert.equal(closeCount, 1);
});
test("explicit filename radix compares only first-header evidence and never changes chunk session values", async () => {
  const data = bytes("normal3"),
    path =
      "P0/" + vectors.normal3.sessionId.toString(16).padStart(8, "0") + ".001";
  const c = card([file(path, data)]);
  assert.equal(
    (await c.inspect(path, { filenameRadix: 16 })).filenameFirstSession,
    "same-numeric-value",
  );
  assert.equal((await c.inspect(path)).filenameFirstSession, "unresolved");
  const p = await c.inspect(path, { filenameRadix: 10 });
  assert.equal(p.metadata.firstHeader.sessionId, vectors.normal3.sessionId);
  await assert.rejects(c.inspect(path, { filenameRadix: 8 }), {
    code: "input",
  });
});
