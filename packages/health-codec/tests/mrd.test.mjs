import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  openMrd,
  mrdBlobSource,
  MrdError,
  mrdDevice,
  mrdAcquisitionFlags,
} from "../dist/clinical/mrd.js";
import { createHealthApi } from "../dist/api/index.js";
const fixtures = JSON.parse(
  await readFile(
    new URL("./fixtures/mrd-vectors.json", import.meta.url),
    "utf8",
  ),
);
const vector = (name = "all22", format = "binary") =>
  fixtures.vectors.find((v) => v.name === name && v.format === format);
const bytes = (v) => new Uint8Array(Buffer.from(v.raw, "base64"));
const source = (data, chunk = 65536) => ({
  at: 0,
  reads: 0,
  closes: 0,
  async read(max, signal) {
    if (signal?.aborted) throw Error("private-abort");
    this.reads++;
    if (this.at === data.length) return null;
    const value = data.subarray(
      this.at,
      Math.min(this.at + Math.min(max, chunk), data.length),
    );
    this.at += value.length;
    return value;
  },
  async close() {
    this.closes++;
  },
});
async function rows(v, options = {}, chunk = 65536) {
  const s = source(bytes(v), chunk),
    r = openMrd(s, { format: v.format, protocol: v.protocol, ...options }),
    out = [];
  for await (const x of r.messages) out.push(x);
  return { out, s, r };
}
const rejects = (p, code) =>
  assert.rejects(
    p,
    (e) =>
      e instanceof MrdError &&
      (!code || e.code === code) &&
      e.message === `MRD ${e.code}`,
  );
async function drain(data, format = "binary", options = {}) {
  const r = openMrd(source(data), { format, ...options });
  for await (const row of r.messages) void row;
}
for (const v of fixtures.vectors)
  test(`reference ${v.name}/${v.format}:typed records,exact consumed bytes and owned close`, async () => {
    const { out, s, r } = await rows(v, {}, 37);
    assert.equal(createHash("sha256").update(bytes(v)).digest("hex"), v.sha256);
    assert.equal(out[0].kind, "schema");
    assert.equal(out.at(-1).kind, "end");
    assert.equal(r.closed, true);
    assert.equal(s.closes, 1);
    assert.deepEqual(
      Buffer.concat(out.map((x) => Buffer.from(x.raw))),
      Buffer.from(bytes(v)),
    );
    assert.equal((await r.messages.next()).done, true);
    if (v.name === "all22")
      assert.deepEqual(
        out.filter((x) => x.kind === "data").map((x) => x.data.kind),
        fixtures.streamTags,
      );
  });
test("all scalar and array data offerings retain exact clocks,flags,native array shapes and complex ordering", async () => {
  for (const format of ["binary", "ndjson"]) {
    const { out } = await rows(vector("all22", format));
    const header = out.find((v) => v.kind === "header").data;
    assert.equal(header.version, 9007199254740993n);
    assert.equal(
      header.experimentalConditions.h1resonanceFrequencyHz,
      9007199254740993n,
    );
    assert.equal(
      header.subjectInformation.patientBirthdate.daysSinceEpoch,
      11016n,
    );
    assert.equal(header.studyInformation.studyTime, 45296123456789n);
    const data = out.filter((x) => x.kind === "data").map((x) => x.data);
    const acquisition = data[0].value;
    assert.equal(
      acquisition.head.acquisitionTimeStampNs,
      18446744073709551615n,
    );
    assert.equal(acquisition.head.flags, (1n << 63n) | 1n);
    assert.equal(
      acquisition.head.flags & mrdAcquisitionFlags.firstInEncodeStep1,
      1n,
    );
    assert.deepEqual(acquisition.data.shape, [1n, 3n]);
    assert.deepEqual(
      Array.from(acquisition.data.data),
      [0, 1.25, 1, 1.25, 2, 1.25],
    );
    assert.equal(acquisition.phase.type, "float32");
    assert.ok(Object.is(acquisition.phase.data[0], -0));
    assert.equal(acquisition.phase.data[1], Infinity);
    assert.ok(Number.isNaN(acquisition.phase.data[2]));
    const waveform = data[2].value;
    assert.equal(waveform.timeStampNs, 18446744073709551615n);
    assert.equal(waveform.data.data[2], 4294967295);
    const ctors = [
      Uint16Array,
      Int16Array,
      Uint32Array,
      Int32Array,
      Float32Array,
      Float64Array,
      Float32Array,
      Float64Array,
    ];
    for (let i = 0; i < 8; i++) {
      const image = data[3 + i].value;
      assert.ok(image.data.data instanceof ctors[i]);
      assert.deepEqual(image.data.shape, [1n, 1n, 1n, 3n]);
      assert.equal(image.meta.get("custom")[1].value, 9007199254740993n);
      assert.ok(Object.is(image.meta.get("custom")[2].value, -0));
    }
    assert.ok(data[14].value.headers.kind === "objects");
    assert.equal(data[15].value.custom.get("__proto__"), "synthetic λ");
    assert.equal(data[20].value.num, 18446744073709551615n);
  }
});
test("populated structured header arrays decode without relying on native NumPy ABI offsets", async () => {
  const binary = (await rows(vector("recon-headers", "binary"))).out.find(
    (v) => v.kind === "data",
  ).data.value.buffers[0].data;
  assert.deepEqual(binary.headers.shape, [1n, 1n, 1n, 1n, 1n]);
  assert.equal(binary.headers.data[0].flags, (1n << 63n) | 1n);
  assert.equal(
    binary.headers.data[0].acquisitionTimeStampNs,
    18446744073709551615n,
  );
  const json = (await rows(vector("all22", "ndjson"))).out
    .filter((v) => v.kind === "data")
    .find((v) => v.data.kind === "imageArray").data.value;
  assert.equal(json.headers.data.length, 1);
  assert.equal(json.headers.data[0].imageType, 1);
  assert.equal(json.meta.kind, "objects");
  assert.ok(json.meta.data[0] instanceof Map);
});
test("noise covariance has its own explicit protocol and no legacy clock conversion", async () => {
  for (const format of ["binary", "ndjson"]) {
    const { out } = await rows(vector("noise", format));
    const n = out[1].data;
    assert.equal(n.sampleCount, 9007199254740993n);
    assert.equal(n.noiseDwellTimeNs, 18446744073709551615n);
    assert.equal(n.matrix.components, 2);
    assert.deepEqual(n.matrix.shape, [3n, 3n]);
  }
  await rejects(drain(bytes(vector("noise", "binary"))), "schema");
});
function unsigned(n) {
  n = BigInt(n);
  const out = [];
  do {
    const b = Number(n & 127n);
    n >>= 7n;
    out.push(b | (n ? 128 : 0));
  } while (n);
  return Buffer.from(out);
}
function binaryPrefix() {
  const data = bytes(vector("empty", "binary"));
  let at = 9,
    n = 0n,
    shift = 0n,
    b;
  do {
    b = data[at++];
    n |= BigInt(b & 127) << shift;
    shift += 7n;
  } while (b & 128);
  return Buffer.from(data.subarray(0, at + Number(n)));
}
const synthetic = (body) =>
  Buffer.concat([binaryPrefix(), Buffer.from([0]), Buffer.from(body)]);
test("empty huge dimensions stay exact; products,ranks and varint overflow reject before sample allocation", async () => {
  const payload = Buffer.concat([
    Buffer.from([1, 13, 2]),
    unsigned((1n << 63n) + 1n),
    Buffer.from([0, 0]),
  ]);
  const r = openMrd(source(synthetic(payload)), { format: "binary" }),
    out = [];
  for await (const row of r.messages) out.push(row);
  assert.deepEqual(out[2].data.value.shape, [(1n << 63n) + 1n, 0n]);
  assert.equal(out[2].data.value.data.length, 0);
  await rejects(
    drain(
      synthetic(
        Buffer.concat([
          Buffer.from([1, 13, 2]),
          unsigned(1n << 63n),
          unsigned(2),
        ]),
      ),
    ),
    "bounds",
  );
  await rejects(drain(synthetic([1, 13, 33])), "bounds");
  await rejects(
    drain(synthetic([255, 255, 255, 255, 255, 255, 255, 255, 255, 2])),
    "value",
  );
  await rejects(drain(synthetic([1, 255])), "value");
});
test("binary exact schema,magic/version,required terminator and buffered trailing-byte checks", async () => {
  const data = bytes(vector("empty", "binary"));
  const badMagic = new Uint8Array(data);
  badMagic[0] = 0;
  await rejects(drain(badMagic), "format");
  const badVersion = new Uint8Array(data);
  badVersion[5] = 2;
  await rejects(drain(badVersion), "version");
  const badSchema = new Uint8Array(data);
  badSchema[20] ^= 1;
  await rejects(drain(badSchema), "schema");
  await rejects(drain(data.subarray(0, data.length - 1)), "truncated");
  await rejects(drain(Buffer.concat([data, Buffer.from([9])])), "format");
  await rejects(drain(Buffer.from([0x79, 0x61])), "truncated");
});
test("large complex payloads use bounded bulk arrays and reject allocation budgets before reading samples", async () => {
  const count = 65536,
    data = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    data[i * 2] = i;
    data[i * 2 + 1] = -i;
  }
  const encoded = synthetic(
    Buffer.concat([
      Buffer.from([1, 13, 1]),
      unsigned(count),
      Buffer.from(data.buffer),
      Buffer.from([0]),
    ]),
  );
  const input = source(encoded, 4096),
    recording = openMrd(input, { format: "binary" }),
    out = [];
  for await (const row of recording.messages) out.push(row);
  const array = out[2].data.value;
  assert.deepEqual(array.shape, [65536n]);
  assert.deepEqual(array.data, data);
  assert.deepEqual(Buffer.concat(out.map((r) => Buffer.from(r.raw))), encoded);
  const boundedSource = source(encoded, 1024),
    bounded = openMrd(boundedSource, {
      format: "binary",
      maxDecodedBytes: 1024,
    });
  await bounded.messages.next();
  await bounded.messages.next();
  await rejects(bounded.messages.next(), "bounds");
  assert.ok(
    boundedSource.at < encoded.length / 2,
    "sample body was not consumed before allocation refusal",
  );
});
test("NDJSON symbolic flags and unknown numeric enums preserve their native meanings", async () => {
  const text = Buffer.from(vector("all22", "ndjson").raw, "base64")
    .toString()
    .replace(
      '"flags":9223372036854775809',
      '"flags":["isNoiseMeasurement","firstInSlice"]',
    )
    .replace('"imageType":"magnitude"', '"imageType":99');
  const out = [];
  for await (const r of openMrd(source(Buffer.from(text)), { format: "ndjson" })
    .messages)
    out.push(r);
  const data = out.filter((v) => v.kind === "data");
  assert.equal(
    data[0].data.value.head.flags,
    mrdAcquisitionFlags.isNoiseMeasurement | mrdAcquisitionFlags.firstInSlice,
  );
  assert.equal(data[3].data.value.head.imageType, 99);
});
test("Yardl NDJSON schema matching allows object-key reordering but never rounds numeric tokens", async () => {
  const v = vector("empty", "ndjson"),
    lines = Buffer.from(v.raw, "base64").toString().split("\n");
  const first = JSON.parse(lines[0]);
  first.yardl = { schema: first.yardl.schema, version: 1 };
  lines[0] = JSON.stringify(first);
  await drain(Buffer.from(lines.join("\n")), "ndjson");
  lines[0] = lines[0].replace(
    '"version":1',
    '"version":1.00000000000000000000001',
  );
  await rejects(drain(Buffer.from(lines.join("\n")), "ndjson"), "version");
  const bad = Buffer.from(v.raw, "base64")
    .toString()
    .replace('"Mrd"', '"Wrong"');
  await rejects(drain(Buffer.from(bad), "ndjson"), "schema");
});
test("NDJSON rejects duplicate keys,wrong union tags,extra fields,truncated lines and invalid UTF8", async () => {
  const text = Buffer.from(
    vector("iterator", "ndjson").raw,
    "base64",
  ).toString();
  const lines = text.trimEnd().split("\n");
  await rejects(drain(Buffer.from(text.slice(0, -1)), "ndjson"), "truncated");
  await rejects(
    drain(
      Buffer.from(lines[0] + '\n{"header":null,"header":null}\n'),
      "ndjson",
    ),
    "format",
  );
  await rejects(
    drain(
      Buffer.from(lines[0] + '\n{"header":null}\n{"data":{"unknown":{}}}\n'),
      "ndjson",
    ),
    "value",
  );
  await rejects(
    drain(
      Buffer.from(text.replace('"measurementUid":3', '"unexpected":3')),
      "ndjson",
    ),
    "schema",
  );
  await rejects(
    drain(
      Buffer.concat([Buffer.from(lines[0] + "\n"), Buffer.from([255, 10])]),
      "ndjson",
    ),
    "format",
  );
  await rejects(drain(Buffer.from(text + "\n"), "ndjson"), "format");
});
test("NDJSON exact64 integers refuse fractional/exponent/native string coercion and overflow", async () => {
  const text = Buffer.from(
    vector("iterator", "ndjson").raw,
    "base64",
  ).toString();
  for (const value of [
    "18446744073709551616",
    "-1",
    "1.5",
    "1e3",
    '"18446744073709551615"',
  ])
    await rejects(
      drain(
        Buffer.from(
          text.replace(
            '"timeStampNs":18446744073709551615',
            '"timeStampNs":' + value,
          ),
        ),
        "ndjson",
      ),
      "value",
    );
  assert.equal({}.polluted, undefined);
});
test("all allocation,node,string,schema,record and source-packet limits are enforced", async () => {
  for (const options of [
    { maxRecordBytes: 50 },
    { maxSchemaBytes: 50 },
    { maxDecodedBytes: 100 },
    { maxValues: 10 },
    { maxStringBytes: 2 },
  ])
    await rejects(rows(vector("all22"), options), "bounds");
  await rejects(rows(vector("all22", "ndjson"), { maxDepth: 2 }), "bounds");
  await rejects(rows(vector("all22", "ndjson"), { maxValues: 100 }), "bounds");
  const s = {
    async read() {
      return new Uint8Array(65537);
    },
    async close() {},
  };
  const r = openMrd(s, { format: "binary" });
  await rejects(r.messages.next(), "input");
  const s2 = {
    async read() {
      return new Uint8Array(0);
    },
    async close() {},
  };
  await rejects(openMrd(s2, { format: "binary" }).messages.next(), "input");
  for (const options of [
    { format: "auto" },
    { format: "binary", maxValues: 0 },
    { format: "binary", maxDecodedBytes: Infinity },
    { format: "binary", protocol: "legacy" },
    { format: "binary", maxDepth: 129 },
  ])
    assert.throws(
      () => openMrd(source(new Uint8Array()), options),
      (e) => e.code === "input",
    );
});
test("one pending read,no prefetch,source snapshot and explicit consumer return release owned input", async () => {
  const data = bytes(vector("iterator"));
  let release;
  const s = source(data);
  const original = s.read;
  s.read = async function (max, signal) {
    await new Promise((resolve) => (release = resolve));
    return original.call(this, max, signal);
  };
  const r = openMrd(s, { format: "binary" });
  assert.equal(s.reads, 0);
  const next = r.messages.next();
  await rejects(r.messages.next(), "busy");
  release();
  await next;
  assert.equal(s.reads, 1);
  await r.messages.return();
  assert.equal(s.closes, 1);
  assert.equal(r.closed, true);
  const s2 = source(bytes(vector("empty")));
  const r2 = openMrd(s2, { format: "binary" });
  const first = await r2.messages.next();
  s2.at = 0;
  s2.read = async () => {
    throw Error("private-should-not-read");
  };
  await r2.messages.return();
  assert.equal(first.value.raw[0], 121);
  assert.equal(s2.closes, 1);
});
test("abort and source failures sanitize diagnostics and close exactly once", async () => {
  const controller = new AbortController();
  let closes = 0;
  const s = {
    read(_max, signal) {
      return new Promise((_, reject) =>
        signal.addEventListener(
          "abort",
          () => reject(Error("secret private source")),
          { once: true },
        ),
      );
    },
    async close() {
      closes++;
    },
  };
  const r = openMrd(s, { format: "binary", signal: controller.signal }),
    pending = r.messages.next();
  controller.abort();
  await rejects(pending, "aborted");
  assert.equal(closes, 1);
  let n = 0;
  const bad = {
    async read() {
      throw Error("private path");
    },
    async close() {
      n++;
    },
  };
  await rejects(openMrd(bad, { format: "binary" }).messages.next(), "io");
  assert.equal(n, 1);
  assert.throws(
    () =>
      openMrd(source(new Uint8Array()), {
        format: "binary",
        signal: controller.signal,
      }),
    (e) => e.code === "aborted",
  );
});
test("common setup,getImaging,finite stream and canonical .api deliver every record once", async () => {
  const scan = createHealthApi({
    scan: mrdDevice({
      open: async (input) =>
        openMrd(source(input.bytes), { format: input.format }),
    }),
  }).device("scan");
  await scan.setup({ bytes: bytes(vector("iterator")), format: "binary" });
  const schema = await scan.getImaging();
  assert.equal(schema.status, "ok");
  assert.equal(schema.data.imaging.kind, "schema");
  const kinds = [];
  for await (const result of scan.stream("imaging"))
    kinds.push(result.data.imaging.kind);
  assert.deepEqual(kinds, ["header", "data", "end"]);
  assert.equal(scan.api.connection().closed, true);
  assert.equal("specific" in scan, false);
  await scan.disconnect();
});
test("Blob reads and small source chunks preserve line and binary scalar boundaries", async () => {
  for (const format of ["binary", "ndjson"]) {
    const v = vector("iterator", format),
      r = openMrd(mrdBlobSource(new Blob([bytes(v)])), {
        format,
        maxChunkBytes: 17,
      });
    let count = 0;
    for await (const row of r.messages) {
      assert.ok(row.raw instanceof Uint8Array);
      count++;
    }
    assert.equal(count, 4);
  }
});
