import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { Worker } from "node:worker_threads";
import { gzipSync } from "node:zlib";
import {
  createDicomWebClient,
  dicomValueRepresentations,
  dicomTags,
  dicomAttribute,
  dicomUid,
  parseDicomJson,
  dicomMediaType,
  readDicomMultipart,
  dicomSearchQuery,
} from "../dist/clinical/dicomweb.js";
const base = "https://pacs.example/dicomweb/",
  path = { studyUid: "1.2.3", seriesUid: "1.2.3.4", instanceUid: "1.2.3.4.5" },
  instancePath = "studies/1.2.3/series/1.2.3.4/instances/1.2.3.4.5",
  encoder = new TextEncoder(),
  wireType =
    'multipart/related; type="application/octet-stream"; boundary="codec-boundary"',
  boundary = "codec-boundary",
  pixel = new Uint8Array([0, 255, 13, 10, 1, 2, 254]);
const dataset = () => ({
  "00080005": { vr: "CS", Value: ["ISO_IR 100"] },
  "00080018": { vr: "UI", Value: [path.instanceUid] },
  "00100010": {
    vr: "PN",
    Value: [
      {
        Alphabetic: "SYNTHETIC^ONLY",
        Ideographic: "架空",
        Phonetic: "synthetic",
      },
      null,
    ],
  },
  "00100020": { vr: "LO", Value: ["synthetic-patient"] },
  "0020000D": { vr: "UI", Value: [path.studyUid] },
  "0020000E": { vr: "UI", Value: [path.seriesUid] },
  "00280030": { vr: "DS", Value: ["0.0700", null, 1.5] },
  "7FE00010": { vr: "OB", BulkDataURI: "./bulkdata/pixel?sig=synthetic" },
  "00111010": {
    vr: "UN",
    InlineBinary: "AP8=",
    nativeExtension: { keep: true },
  },
});
const json = (v, status = 200, headers = {}) =>
    new Response(typeof v === "string" ? v : JSON.stringify(v), {
      status,
      headers: { "content-type": "application/dicom+json", ...headers },
    }),
  error = (code, status) => (e) =>
    e?.code === code && (status === undefined || e.status === status);
async function* chunks(...items) {
  for (const item of items) yield item;
}
async function collect(source) {
  const out = [];
  for await (const item of source) out.push(item);
  return out;
}
function multipart(
  parts,
  {
    boundary: bound = boundary,
    preamble = "",
    epilogue = "",
    eof = false,
  } = {},
) {
  const out = [];
  if (preamble) out.push(Buffer.from(preamble));
  for (const [i, p] of parts.entries()) {
    out.push(
      Buffer.from(
        (i ? "\r\n" : "") +
          "--" +
          bound +
          "\r\n" +
          (p.headers ??
            "Content-Type: application/octet-stream\r\nContent-Location: /native/frames/1") +
          "\r\n\r\n",
      ),
    );
    out.push(Buffer.from(p.body));
  }
  out.push(
    Buffer.from("\r\n--" + bound + "--" + (eof ? "" : "\r\n") + epilogue),
  );
  return new Uint8Array(Buffer.concat(out));
}
function fixture(options = {}) {
  const { fetch: custom, ...rest } = options,
    calls = [];
  const client = createDicomWebClient({
    baseUrl: base,
    getAccessToken: async () => "synthetic-token",
    ...rest,
    fetch: async (url, init) => {
      calls.push({ url, init });
      if (custom) return custom(url, init);
      if (
        !url.includes("/bulkdata/") &&
        (url.endsWith("/metadata") || new URL(url).search)
      )
        return json([dataset()]);
      return new Response(multipart([{ body: pixel }]), {
        headers: { "content-type": wireType },
      });
    },
  });
  return { client, calls };
}

test("all 34 VRs have native model envelopes and do not coerce strings, numeric lexemes or binary encodings", () => {
  assert.equal(dicomValueRepresentations.length, 34);
  const d = {},
    binary = new Set(["OB", "OD", "OF", "OL", "OV", "OW", "UN"]),
    number = new Set(["FL", "FD", "SL", "SS", "UL", "US"]),
    textNumber = new Set(["DS", "IS", "SV", "UV"]);
  for (const [i, vr] of dicomValueRepresentations.entries()) {
    const a = { vr };
    if (binary.has(vr)) a.InlineBinary = "AP8=";
    else
      a.Value = [
        vr === "SQ"
          ? {}
          : vr === "PN"
            ? { Alphabetic: "SYNTHETIC^ONLY" }
            : vr === "AT"
              ? "00100020"
              : number.has(vr)
                ? 42
                : textNumber.has(vr)
                  ? "9007199254740993"
                  : "native",
      ];
    d["0011" + (0x1000 + i).toString(16).toUpperCase()] = a;
  }
  const parsed = parseDicomJson(JSON.stringify([d]));
  assert.deepEqual(parsed, [d]);
  for (const tag of Object.keys(d))
    assert.equal(dicomAttribute(parsed[0], tag, d[tag].vr).vr, d[tag].vr);
});
test("native null/empty/absent attributes, person-name groups, empty sequence items and private extensions survive", () => {
  const d = dataset();
  d["00081030"] = { vr: "LO" };
  d["00400275"] = {
    vr: "SQ",
    Value: [{}, { "00111012": { vr: "UT", Value: ["raw"], native: true } }],
  };
  const p = parseDicomJson(JSON.stringify([d]))[0];
  assert.equal(p["00081030"].Value, undefined);
  assert.equal(p["00100010"].Value[1], null);
  assert.equal(p["00100010"].Value[0].Ideographic, "架空");
  assert.deepEqual(p["00400275"].Value[0], {});
  assert.equal(p["00111010"].nativeExtension.keep, true);
  assert.equal(dicomAttribute(p, "00080060", "CS"), undefined);
  assert.throws(
    () => dicomAttribute(p, dicomTags.PatientName, "LO"),
    error("protocol"),
  );
});
test("invalid VR/storage/null/array/tag structures fail without repairing the source", () => {
  for (const d of [
    { "00100010": { vr: "XX" } },
    { "0010001a": { vr: "LO", Value: ["x"] } },
    { bad: { vr: "LO" } },
    { "00100010": { vr: "PN", Value: ["SYNTHETIC"] } },
    { "00100010": { vr: "PN", Value: [{ Alphabetic: 1 }] } },
    { "00400275": { vr: "SQ", Value: [null] } },
    { "7FE00010": { vr: "OB", Value: [1] } },
    { "7FE00010": { vr: "OB", InlineBinary: "invalid!" } },
    { "00100020": { vr: "LO", BulkDataURI: "https://x.example/b" } },
    { "00280010": { vr: "US", Value: ["12"] } },
    { "00080009": { vr: "AT", Value: ["bad"] } },
    { "7FE00010": { vr: "OB", InlineBinary: "AA==", BulkDataURI: "x" } },
  ])
    assert.throws(() => parseDicomJson(JSON.stringify([d])), error("protocol"));
  assert.throws(() => parseDicomJson("{}"), error("protocol"));
  assert.throws(() => parseDicomJson("\ufeff[]"));
  assert.throws(() => parseDicomJson("["), error("protocol"));
});
test("JSON dataset/node/depth budgets and factory configuration fail explicitly", () => {
  assert.throws(
    () => parseDicomJson("[{},{}]", { maxDatasets: 1 }),
    error("capacity"),
  );
  assert.throws(
    () => parseDicomJson(JSON.stringify([dataset()]), { maxNodes: 2 }),
    error("capacity"),
  );
  assert.throws(
    () => parseDicomJson(JSON.stringify([dataset()]), { maxDepth: 2 }),
    error("capacity"),
  );
  assert.throws(
    () => createDicomWebClient({ baseUrl: base, maxNodes: 0 }),
    error("input"),
  );
});
test("request UIDs reject paths, leading zero components, whitespace and overlength values", () => {
  assert.equal(dicomUid("1.2.840.10008.1.2.1"), "1.2.840.10008.1.2.1");
  for (const uid of [
    "1.02.3",
    "../1",
    "1/2",
    "1..2",
    "1.2?x",
    "1.2#x",
    " 1.2",
    "1.".repeat(33) + "1",
  ])
    assert.throws(() => dicomUid(uid), error("input"));
});
test("MIME media parser handles quoted parameters without accepting duplicate/injected/malformed headers", () => {
  const p = dicomMediaType(
    'Multipart/Related; type="application/dicom"; boundary="a:b"; transfer-syntax=1.2.3',
  );
  assert.equal(p.type, "multipart/related");
  assert.equal(p.parameters.boundary, "a:b");
  for (const value of [
    "application/dicom\r\nx: y",
    "multipart/related; boundary=x; Boundary=y",
    'multipart/related; boundary="unterminated',
    'multipart/related; boundary="a"b"',
    "application/dicom; x=",
    "not-a-media-type",
  ])
    assert.throws(() => dicomMediaType(value));
});
test("multipart preserves binary payloads and false boundary prefixes over every wire split", async () => {
  const first = encoder.encode(
      "raw\r\n--codec-boundaryX\r\n--codec-boundary--X\r\ntrailing",
    ),
    wire = multipart([{ body: first }, { body: pixel }]);
  for (let i = 0; i <= wire.length; i++) {
    const parts = await collect(
      readDicomMultipart(
        chunks(wire.subarray(0, i), wire.subarray(i)),
        wireType,
      ),
    );
    assert.equal(parts.length, 2);
    assert.deepEqual(parts[0].body, first);
    assert.deepEqual(parts[1].body, pixel);
    assert.equal(parts[1].index, 2);
    assert.equal(parts[0].headers["content-location"], "/native/frames/1");
    assert.ok(
      new TextDecoder()
        .decode(parts[0].rawHeaderBytes)
        .startsWith("Content-Type:"),
    );
  }
});
test("one-byte chunks, preamble/epilogue and closing delimiter at EOF preserve exact ownership", async () => {
  const wire = multipart([{ body: pixel }], {
      preamble: "synthetic MIME preamble\r\n",
      epilogue: "end",
    }),
    source = (async function* () {
      for (const b of wire) yield new Uint8Array([b]);
    })(),
    parts = await collect(readDicomMultipart(source, wireType));
  assert.deepEqual(parts[0].body, pixel);
  const final = await collect(
    readDicomMultipart(
      chunks(multipart([{ body: pixel }], { eof: true })),
      wireType,
    ),
  );
  assert.deepEqual(final[0].body, pixel);
  const slab = Buffer.alloc(wire.length + 16);
  slab.set(wire, 8);
  const p = await collect(
    readDicomMultipart(chunks(slab.subarray(8, 8 + wire.length)), wireType),
  );
  slab.fill(0);
  assert.deepEqual(p[0].body, pixel);
});
test("truncated MIME, duplicate/folded headers, unsupported transfer encodings and invalid boundaries fail", async () => {
  for (const wire of [
    encoder.encode("--codec-boundary\r\n"),
    multipart([
      {
        headers:
          "Content-Type: application/octet-stream\r\ncontent-type: application/octet-stream",
        body: pixel,
      },
    ]),
    multipart([
      {
        headers: "Content-Type: application/octet-stream\r\n folded",
        body: pixel,
      },
    ]),
    multipart([
      {
        headers:
          "Content-Type: application/octet-stream\r\nContent-Transfer-Encoding: base64",
        body: pixel,
      },
    ]),
  ])
    await assert.rejects(collect(readDicomMultipart(chunks(wire), wireType)));
  for (const type of [
    "multipart/related",
    'multipart/related; boundary="x "',
    'multipart/related; boundary="' + "a".repeat(71) + '"',
    "text/plain; boundary=x",
  ])
    await assert.rejects(
      collect(readDicomMultipart(chunks(new Uint8Array()), type)),
    );
});
test("multipart byte/part/header/chunk/envelope limits and no-data loop guards close their sources", async () => {
  const two = multipart([{ body: pixel }, { body: pixel }]);
  for (const options of [
    { maxPartBytes: 2 },
    { maxParts: 1 },
    { maxHeaderBytes: 16 },
    { maxBytes: 16 },
    { maxChunkBytes: 1 },
  ]) {
    let closed = false;
    const source = (async function* () {
      try {
        yield two;
      } finally {
        closed = true;
      }
    })();
    await assert.rejects(
      collect(readDicomMultipart(source, wireType, options)),
      error("capacity"),
    );
    assert.equal(closed, true);
  }
  await assert.rejects(
    collect(
      readDicomMultipart(
        chunks(multipart([{ body: pixel }], { epilogue: "123" })),
        wireType,
        { maxEnvelopeBytes: 2 },
      ),
    ),
    error("capacity"),
  );
  let closed = false;
  const empty = (async function* () {
    try {
      while (true) yield new Uint8Array();
    } finally {
      closed = true;
    }
  })();
  await assert.rejects(
    collect(readDicomMultipart(empty, wireType)),
    error("capacity"),
  );
  assert.equal(closed, true);
});
test("breaking multipart iteration releases its source without reading another chunk", async () => {
  let reads = 0,
    closed = false;
  const first = multipart([{ body: pixel }, { body: pixel }]),
    source = (async function* () {
      try {
        reads++;
        yield first;
        reads++;
        yield first;
      } finally {
        closed = true;
      }
    })();
  for await (const part of readDicomMultipart(source, wireType)) {
    assert.deepEqual(part.body, pixel);
    break;
  }
  assert.equal(reads, 1);
  assert.equal(closed, true);
});
test("QIDO query handles native tag/keyword/sequence filters, matching controls and repeated include fields", () => {
  const q = dicomSearchQuery({
    match: {
      PatientName: "SYNTHETIC^ONLY*",
      StudyDate: "20260101-20261023",
      "00400275.00400009": "x&y=λ",
    },
    include: ["StudyInstanceUID", "00081030"],
    limit: 25,
    offset: 50,
    fuzzyMatching: true,
    emptyValueMatching: false,
    multipleValueMatching: true,
  });
  assert.equal(q.get("PatientName"), "SYNTHETIC^ONLY*");
  assert.equal(q.get("00400275.00400009"), "x&y=λ");
  assert.deepEqual(q.getAll("includefield"), ["StudyInstanceUID", "00081030"]);
  assert.equal(q.get("fuzzymatching"), "true");
  assert.equal(q.get("emptyvaluematching"), "false");
  assert.equal(q.get("multiplevaluematching"), "true");
  assert.equal(q.get("limit"), "25");
  assert.equal(q.get("offset"), "50");
  for (const query of [
    { limit: 0 },
    { offset: -1 },
    { match: { limit: "1000" } },
    { match: { "../bad": "x" } },
    { match: { PatientID: ["x"] } },
    { include: [] },
    { include: ["PatientID", "PatientID"] },
    { fuzzyMatching: "true" },
  ])
    assert.throws(() => dicomSearchQuery(query));
});
test("all six native search resource paths are explicit and imports/factories stay inert", async () => {
  const f = fixture();
  assert.equal(f.calls.length, 0);
  await f.client.search.studies();
  await f.client.search.series();
  await f.client.search.series({ studyUid: path.studyUid });
  await f.client.search.instances();
  await f.client.search.instances({ studyUid: path.studyUid });
  await f.client.search.instances(path);
  assert.deepEqual(
    f.calls.map((c) => new URL(c.url).pathname),
    [
      "/dicomweb/studies",
      "/dicomweb/series",
      "/dicomweb/studies/1.2.3/series",
      "/dicomweb/instances",
      "/dicomweb/studies/1.2.3/instances",
      "/dicomweb/" + instancePath.replace("/instances/1.2.3.4.5", "/instances"),
    ],
  );
  assert.throws(
    () => f.client.search.instances({ seriesUid: path.seriesUid }),
    error("input"),
  );
  f.client.close();
});
test("native query warnings, partial status and exact decimal text survive; no hidden next-page or report request occurs", async () => {
  const text = JSON.stringify([dataset()]).replace("1.5", "1.5000"),
    f = fixture({
      fetch: async () =>
        json(text, 206, {
          warning:
            "299 native incomplete result; status report at https://outside.example/report",
        }),
    }),
    r = await f.client.search.studies();
  assert.equal(r.data, r.raw);
  assert.equal(r.status, 206);
  assert.ok(r.warning.startsWith("299"));
  assert.ok(r.rawText.includes("1.5000"));
  assert.equal(f.calls.length, 1);
  f.client.close();
});
test("legacy empty 204 query responses have the same native data/raw array", async () => {
  const f = fixture({ fetch: async () => new Response(null, { status: 204 }) }),
    r = await f.client.search.studies();
  assert.equal(r.status, 204);
  assert.equal(r.data, r.raw);
  assert.deepEqual(r.data, []);
  assert.equal(r.rawText, "");
  await assert.rejects(
    f.client.metadata.study(path.studyUid),
    error("protocol"),
  );
  f.client.close();
});
test("study/series/instance metadata is bound to requested native UIDs and never auto-loads bulk data", async () => {
  const f = fixture();
  await f.client.metadata.study(path.studyUid);
  await f.client.metadata.series(path);
  const r = await f.client.metadata.instance(path);
  assert.equal(r.bulkData.length, 1);
  assert.deepEqual(r.bulkData[0].path, [0, "7FE00010"]);
  assert.equal(f.calls.length, 3);
  assert.equal(
    new Headers(f.calls[2].init.headers).get("accept"),
    "application/dicom+json",
  );
  for (const tag of ["0020000D", "0020000E", "00080018"]) {
    const wrong = dataset();
    wrong[tag] = { vr: "UI", Value: ["9.9"] };
    const g = fixture({ fetch: async () => json([wrong]) });
    await assert.rejects(g.client.metadata.instance(path), error("protocol"));
    g.client.close();
  }
  f.client.close();
});
test("metadata scope is captured before asynchronous transport and cannot be changed by mutating host input", async () => {
  let release;
  const pending = new Promise((r) => (release = r)),
    f = fixture({
      fetch: async () => {
        await pending;
        return json([dataset()]);
      },
    }),
    mutable = { ...path },
    promise = f.client.metadata.instance(mutable);
  mutable.studyUid = "9.9";
  release();
  assert.equal((await promise).data[0]["0020000D"].Value[0], path.studyUid);
  f.client.close();
});
test("binary references resolve relative to their metadata request, preserve URI queries and resist native mutation", async () => {
  const f = fixture(),
    r = await f.client.metadata.instance(path),
    ref = r.bulkData[0];
  r.raw[0]["7FE00010"].BulkDataURI = "https://evil.example/replaced";
  const parts = await collect(
    f.client.retrieve.bulkData(ref, { authorization: "none" }),
  );
  assert.deepEqual(parts[0].body, pixel);
  assert.equal(
    f.calls.at(-1).url,
    base + instancePath + "/bulkdata/pixel?sig=synthetic",
  );
  assert.equal(
    new Headers(f.calls.at(-1).init.headers).has("authorization"),
    false,
  );
  f.client.close();
});
test("external bulk downloads require separate download and bearer recipient prefixes", async () => {
  const url = "https://files.example/objects/pixel?sig=synthetic",
    d = dataset();
  d["7FE00010"].BulkDataURI = url;
  const factory = (options) =>
    fixture({
      ...options,
      fetch: async (u) =>
        u.endsWith("/metadata")
          ? json([d])
          : new Response(pixel, {
              headers: { "content-type": "application/octet-stream" },
            }),
    });
  const a = factory({
      allowedBulkDataBases: ["https://files.example/objects/"],
    }),
    ar = await a.client.metadata.instance(path);
  assert.throws(
    () =>
      a.client.retrieve.bulkData(ar.bulkData[0], { authorization: "bearer" }),
    error("origin"),
  );
  await collect(
    a.client.retrieve.bulkData(ar.bulkData[0], { authorization: "none" }),
  );
  assert.equal(
    new Headers(a.calls.at(-1).init.headers).has("authorization"),
    false,
  );
  a.client.close();
  const b = factory({
      allowedBulkDataBases: ["https://files.example/objects/"],
      allowedBearerBulkDataBases: ["https://files.example/objects/"],
    }),
    br = await b.client.metadata.instance(path);
  await collect(
    b.client.retrieve.bulkData(br.bulkData[0], { authorization: "bearer" }),
  );
  assert.equal(
    new Headers(b.calls.at(-1).init.headers).get("authorization"),
    "Bearer synthetic-token",
  );
  b.client.close();
});
test("copied/foreign bulk references, missing auth policy and unapproved URIs fail before download", async () => {
  const a = fixture(),
    b = fixture(),
    r = await a.client.metadata.instance(path),
    ref = r.bulkData[0];
  assert.throws(
    () => a.client.retrieve.bulkData({ ...ref }, { authorization: "none" }),
    error("state"),
  );
  assert.throws(
    () => b.client.retrieve.bulkData(ref, { authorization: "none" }),
    error("state"),
  );
  assert.throws(() => a.client.retrieve.bulkData(ref, {}), error("input"));
  assert.equal(a.calls.length, 1);
  assert.equal(b.calls.length, 0);
  a.client.close();
  b.client.close();
});
test("native study/series/instance retrieval keeps payloads and original MIME headers", async () => {
  const f = fixture({
    fetch: async () =>
      new Response(
        multipart([
          {
            body: pixel,
            headers:
              "Content-Type: application/dicom\r\nContent-Location: /native/object",
          },
        ]),
        {
          headers: {
            "content-type":
              'multipart/related; type="application/dicom"; boundary=codec-boundary',
          },
        },
      ),
  });
  for (const stream of [
    f.client.retrieve.study(path.studyUid),
    f.client.retrieve.series(path),
    f.client.retrieve.instance(path),
  ]) {
    const p = await collect(stream);
    assert.deepEqual(p[0].body, pixel);
    assert.equal(p[0].contentLocation, "/native/object");
    assert.equal(p[0].transferSyntax, null);
  }
  assert.deepEqual(
    f.calls.map((c) => new URL(c.url).pathname),
    [
      "/dicomweb/studies/1.2.3",
      "/dicomweb/studies/1.2.3/series/1.2.3.4",
      "/dicomweb/" + instancePath,
    ],
  );
  f.client.close();
});
test("frame requests are ordered one-based selections, not positional guesses about returned parts", async () => {
  const f = fixture();
  const r = await collect(
    f.client.retrieve.frames(path, [1, 3, 5], { transferSyntax: "*" }),
  );
  assert.equal(r.length, 1);
  assert.equal(
    new URL(f.calls[0].url).pathname,
    "/dicomweb/" + instancePath + "/frames/1,3,5",
  );
  assert.ok(
    new Headers(f.calls[0].init.headers)
      .get("accept")
      .includes("transfer-syntax=*"),
  );
  for (const frames of [[], [0], [2, 1], [1, 1], [1.5], [2147483648]])
    assert.throws(() => f.client.retrieve.frames(path, frames), error("input"));
  assert.equal(f.calls.length, 1);
  f.client.close();
});
test("declared transfer syntax is preserved and an explicit mismatched/wildcard response syntax is rejected", async () => {
  for (const [syntax, expect] of [
    ["1.2.840.10008.1.2.1", true],
    ["1.2.840.10008.1.2.4.50", false],
    ["*", false],
  ]) {
    const f = fixture({
        fetch: async () =>
          new Response(pixel, {
            headers: {
              "content-type":
                "application/octet-stream; transfer-syntax=" + syntax,
            },
          }),
      }),
      read = collect(
        f.client.retrieve.frames(path, [1], {
          transferSyntax: "1.2.840.10008.1.2.1",
        }),
      );
    if (expect) assert.equal((await read)[0].transferSyntax, syntax);
    else await assert.rejects(read, error("protocol"));
    f.client.close();
  }
});
test("multipart root media parameters carry transfer syntax and must agree with each part", async () => {
  const syntax = "1.2.840.10008.1.2.1", other = "1.2.840.10008.1.2.4.50";
  const contentType = `multipart/related; type="application/octet-stream; transfer-syntax=${syntax}"; boundary=${boundary}`;
  for (const [outer, part, success] of [
    [contentType, "", true],
    [contentType + "; transfer-syntax=" + syntax, "; transfer-syntax=" + syntax, true],
    [contentType, "; transfer-syntax=" + other, false],
    [contentType + "; transfer-syntax=" + other, "", false],
    [contentType.replace(syntax, "*"), "", false],
    [contentType.replace("application/octet-stream", "image/jpeg"), "", false],
  ]) {
    const f = fixture({ fetch: async () => new Response(
      multipart([{ body: pixel, headers: "Content-Type: application/octet-stream" + part }]),
      { headers: { "content-type": outer } },
    ) });
    try {
      const read = collect(f.client.retrieve.frames(path, [1]));
      if (success) {
        const [frame] = await read;
        assert.deepEqual(frame.body, pixel);
        assert.equal(frame.transferSyntax, syntax);
        assert.equal(frame.responseContentType, outer);
      } else await assert.rejects(read, error("protocol"));
    } finally { f.client.close(); }
  }
});
test("MIME/media mismatch fails while 206 warning and exact native frame bytes are retained", async () => {
  const f = fixture({
      fetch: async () =>
        new Response(multipart([{ body: pixel }]), {
          status: 206,
          headers: { "content-type": wireType, warning: "299 native partial" },
        }),
    }),
    p = await collect(f.client.retrieve.frames(path, [1, 2]));
  assert.equal(p[0].responseStatus, 206);
  assert.equal(p[0].warning, "299 native partial");
  assert.deepEqual(p[0].body, pixel);
  f.client.close();
  const wrong = fixture({
    fetch: async () =>
      new Response(pixel, { headers: { "content-type": "text/html" } }),
  });
  await assert.rejects(
    collect(wrong.client.retrieve.frames(path, [1])),
    error("protocol"),
  );
  wrong.client.close();
});
test("singlepart response and every retrieval budget are bounded before or during reads", async () => {
  const f = fixture({
    fetch: async () =>
      new Response(pixel, {
        headers: { "content-type": "application/octet-stream" },
      }),
  });
  assert.deepEqual(
    (await collect(f.client.retrieve.frames(path, [1])))[0].body,
    pixel,
  );
  const before = f.calls.length;
  await assert.rejects(
    collect(f.client.retrieve.frames(path, [1], { maxParts: 0 })),
    error("input"),
  );
  await assert.rejects(
    collect(f.client.retrieve.frames(path, [1], { maxHeaderBytes: 1 })),
    error("input"),
  );
  assert.equal(f.calls.length, before);
  await assert.rejects(
    collect(f.client.retrieve.frames(path, [1], { maxPartBytes: 2 })),
    error("capacity"),
  );
  f.client.close();
});
test("native HTTP status report survives without leaking identifiers, tokens or diagnostic text into error messages", async () => {
  const f = fixture({
    fetch: async () =>
      new Response("synthetic-patient-only: no access", {
        status: 403,
        headers: { "content-type": "text/plain" },
      }),
  });
  await assert.rejects(f.client.search.studies(), (e) => {
    assert.equal(e.status, 403);
    assert.equal(e.report.text, "synthetic-patient-only: no access");
    assert.ok(!/pacs|patient|token/.test(e.message));
    return true;
  });
  assert.equal(f.calls.length, 1);
  f.client.close();
});
test("redirects, endpoint escapes, rejected tokens, malformed metadata and charset mismatches never fall back", async () => {
  for (const url of [
    "https://u:p@pacs.example/dicomweb/",
    "http://pacs.example/dicomweb/",
    "https://pacs.example/dicomweb/?x=1",
    "https://pacs.example/dicomweb/%2fescape/",
  ])
    assert.throws(() => createDicomWebClient({ baseUrl: url }));
  for (const response of [
    () =>
      new Response(null, {
        status: 302,
        headers: { location: "https://evil.example/" },
      }),
    () => json([dataset()], 200, { "content-type": "application/json" }),
    () =>
      json([dataset()], 200, {
        "content-type": "application/dicom+json; charset=iso-8859-1",
      }),
    () =>
      new Response(new Uint8Array([255]), {
        headers: { "content-type": "application/dicom+json" },
      }),
  ]) {
    const f = fixture({ fetch: async () => response() });
    await assert.rejects(f.client.search.studies());
    assert.equal(f.calls.length, 1);
    f.client.close();
  }
  let calls = 0;
  const c = createDicomWebClient({
    baseUrl: base,
    getAccessToken: async () => {
      throw new Error("synthetic private");
    },
    fetch: async () => {
      calls++;
      return json([]);
    },
  });
  await assert.rejects(c.search.studies(), error("protocol"));
  assert.equal(calls, 0);
  c.close();
});
test("shared transport bounds stalled tokens, management bodies and active reader credit", async () => {
  const c = createDicomWebClient({
      baseUrl: base,
      timeoutMs: 100,
      maxConcurrentRequests: 1,
      getAccessToken: () => new Promise(() => {}),
      fetch: async () => json([]),
    }),
    one = c.search.studies();
  await assert.rejects(c.search.studies(), error("capacity"));
  await assert.rejects(one, error("deadline"));
  c.close();
  const f = fixture({
    timeoutMs: 100,
    fetch: async () =>
      new Response(new ReadableStream({}), {
        headers: { "content-type": "application/dicom+json" },
      }),
  });
  await assert.rejects(f.client.search.studies(), error("deadline"));
  f.client.close();
});
test("consumer pauses do not consume network inactivity deadlines; close cancels paused streams", async () => {
  let canceled = false;
  const wire = multipart([{ body: pixel }, { body: pixel }]),
    f = fixture({
      timeoutMs: 100,
      maxConcurrentRequests: 1,
      fetch: async () =>
        new Response(
          new ReadableStream({
            start(c) {
              c.enqueue(wire);
            },
            cancel() {
              canceled = true;
            },
          }),
          { headers: { "content-type": wireType } },
        ),
    }),
    iterator = f.client.retrieve.frames(path, [1, 2]);
  assert.deepEqual((await iterator.next()).value.body, pixel);
  await assert.rejects(f.client.search.studies(), error("capacity"));
  await new Promise((r) => setTimeout(r, 150));
  assert.deepEqual((await iterator.next()).value.body, pixel);
  f.client.close();
  assert.equal(canceled, true);
  await assert.rejects(iterator.next(), error("closed"));
  await iterator.return();
});
test("completed parts preceding truncated final MIME remain visible; the damaged response is not called complete", async () => {
  const wire = multipart([{ body: pixel }, { body: pixel }]).subarray(0, -20),
    f = fixture({
      fetch: async () =>
        new Response(wire, { headers: { "content-type": wireType } }),
    }),
    it = f.client.retrieve.frames(path, [1, 2]);
  assert.deepEqual((await it.next()).value.body, pixel);
  await assert.rejects(it.next(), error("protocol"));
  f.client.close();
});
test("actual loopback HTTP covers QIDO, UID-bound metadata, frame retrieval and explicit local bulk download", async () => {
  let origin;
  const seen = [];
  const server = createServer((req, res) => {
    seen.push({ url: req.url, token: req.headers.authorization });
    if (req.url.includes("/frames/")) {
      res.writeHead(200, { "content-type": wireType });
      const wire = multipart([{ body: pixel }]);
      res.write(wire.subarray(0, 17));
      res.end(wire.subarray(17));
    } else if (req.url.includes("/bulkdata/")) {
      const compressed = gzipSync(pixel);
      res.writeHead(200, {
        "content-type": "application/octet-stream",
        "content-encoding": "gzip",
        "content-length": compressed.length,
      });
      res.end(compressed);
    } else {
      res.writeHead(200, { "content-type": "application/dicom+json" });
      res.end(JSON.stringify([dataset()]));
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = "http://127.0.0.1:" + server.address().port;
  const c = createDicomWebClient({
    baseUrl: origin + "/dicomweb/",
    allowHttpLoopback: true,
    getAccessToken: async () => "synthetic-token",
  });
  try {
    assert.equal((await c.search.studies()).data.length, 1);
    const metadata = await c.metadata.instance(path);
    assert.deepEqual(
      (await collect(c.retrieve.frames(path, [1])))[0].body,
      pixel,
    );
    assert.deepEqual(
      (
        await collect(
          c.retrieve.bulkData(metadata.bulkData[0], { authorization: "none" }),
        )
      )[0].body,
      pixel,
    );
    assert.equal(seen.length, 4);
    assert.equal(seen[0].token, "Bearer synthetic-token");
    assert.equal(seen.at(-1).token, undefined);
  } finally {
    c.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
test("actual worker parses metadata and transfers exact binary parts without a vendor runtime", async () => {
  const worker = new Worker(
    new URL("./fixtures/dicomweb-worker.mjs", import.meta.url),
    { type: "module" },
  );
  try {
    const wire = multipart([{ body: pixel }]),
      result = new Promise((resolve, reject) => {
        worker.once("message", resolve);
        worker.once("error", reject);
      });
    worker.postMessage(
      { wire, contentType: wireType, metadata: JSON.stringify([dataset()]) },
      [wire.buffer],
    );
    const decoded = await result;
    assert.equal(wire.byteLength, 0);
    assert.equal(decoded.vrCount, 34);
    assert.equal(decoded.metadata[0]["00100020"].Value[0], "synthetic-patient");
    assert.deepEqual(decoded.parts[0].body, pixel);
  } finally {
    await worker.terminate();
  }
});
test("large binary parts grow geometrically across varied chunk boundaries with no delimiter-tail loss", async () => {
  const body = new Uint8Array(131093);
  for (let i = 0; i < body.length; i++) body[i] = (i * 37 + 13) % 256;
  body.set(encoder.encode("\r\n--codec-boundaryX"), 4090);
  const wire = multipart([{ body }, { body: pixel }]),
    source = (async function* () {
      let at = 0;
      while (at < wire.length) {
        const n = 1 + ((at * 17) % 7919);
        yield wire.subarray(at, at + n);
        at += n;
      }
    })(),
    parts = await collect(readDicomMultipart(source, wireType));
  assert.deepEqual(parts[0].body, body);
  assert.deepEqual(parts[1].body, pixel);
});
test("malformed or unapproved native BulkDataURI targets fail without exposing their URI in errors", async () => {
  for (const uri of [
    "http://[invalid",
    "https://user:password@pacs.example/dicomweb/raw",
    "https://evil.example/raw",
    "../../../../../../../../outside",
    "/dicomweb-other/raw",
    "/dicomweb/raw%2Fescape",
    "..\\..\\outside",
  ]) {
    const d = dataset();
    d["7FE00010"].BulkDataURI = uri;
    const f = fixture({ fetch: async () => json([d]) }),
      m = await f.client.metadata.instance(path);
    assert.throws(
      () =>
        f.client.retrieve.bulkData(m.bulkData[0], { authorization: "none" }),
      (e) => {
        assert.ok(["input", "origin"].includes(e.code));
        assert.ok(!e.message.includes(uri));
        return true;
      },
    );
    assert.equal(f.calls.length, 1);
    f.client.close();
  }
});
test("MIME part lengths are validated while Fetch-decoded singlepart HTTP lengths stay native", async () => {
  for (const length of [String(pixel.length), "1"]) {
    const f = fixture({
        fetch: async () =>
          new Response(
            multipart([
              {
                body: pixel,
                headers:
                  "Content-Type: application/octet-stream\r\nContent-Length: " +
                  length,
              },
            ]),
            { headers: { "content-type": wireType } },
          ),
      }),
      stream = collect(f.client.retrieve.frames(path, [1]));
    if (length === "1") await assert.rejects(stream, error("protocol"));
    else
      assert.equal((await stream)[0].responseHeaders["content-type"], wireType);
    f.client.close();
  }
  const f = fixture({
      fetch: async () =>
        new Response(pixel, {
          headers: {
            "content-type": "application/octet-stream",
            "content-length": "1",
            "content-encoding": "gzip",
          },
        }),
    }),
    r = await collect(f.client.retrieve.frames(path, [1]));
  assert.deepEqual(r[0].body, pixel);
  assert.equal(r[0].rawHeaderBytes.length, 0);
  assert.equal(r[0].responseHeaders["content-encoding"], "gzip");
  f.client.close();
});
test("a configured large metadata budget accepts one large Fetch chunk without borrowing the binary chunk cap", async () => {
  const d = dataset();
  d["00111011"] = { vr: "UT", Value: ["x".repeat(1100000)] };
  const f = fixture({
      maxResponseBytes: 2097152,
      fetch: async () => json([d]),
    }),
    m = await f.client.metadata.instance(path);
  assert.equal(m.data[0]["00111011"].Value[0].length, 1100000);
  f.client.close();
});
test("nested waveform BulkDataURI references retain their sequence-item path without inventing live sensor values", async () => {
  const d = dataset();
  d["54000100"] = {
    vr: "SQ",
    Value: [{ 54001010: { vr: "OW", BulkDataURI: "./bulkdata/waveform" } }],
  };
  const f = fixture({ fetch: async () => json([d]) }),
    m = await f.client.metadata.instance(path),
    waveform = m.bulkData.find((r) => r.vr === "OW");
  assert.deepEqual(waveform.path, [0, "54000100", 0, "54001010"]);
  assert.equal(m.bulkData.length, 2);
  assert.equal(
    m.raw[0]["54000100"].Value[0]["54001010"].BulkDataURI,
    "./bulkdata/waveform",
  );
  assert.equal(f.calls.length, 1);
  f.client.close();
});
