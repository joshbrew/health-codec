import test from "node:test";
import assert from "node:assert/strict";
import {
  openBidsDataset,
  bidsBlobFile,
  bidsBrowserFiles,
  parseBidsName,
  bidsDevice,
  BidsError,
  bidsVersion,
} from "../dist/files/bids.js";
import { binaryFile } from "../dist/files/binary.js";
import { createHealthApi } from "../dist/api/index.js";
import { openNifti, niftiValues } from "../dist/files/nifti.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
const enc = new TextEncoder();
const file = (path, text) => ({
  path,
  source: binaryFile(
    enc.encode(typeof text === "string" ? text : JSON.stringify(text)),
  ),
});
const description = { Name: "Synthetic BIDS test", BIDSVersion: "1.11.2" };
const target = "sub-01/func/sub-01_task-rest_acq-longtr_bold.nii";
const files = (extra = [], desc = description) => [
  file("dataset_description.json", desc),
  file(target, ""),
  ...extra,
];
const error = (code) => (e) =>
  e instanceof BidsError && e.code === code && !e.message.includes("Synthetic");

test("BIDS version and specification inheritance example: lower keys replace, absent keys persist, unrelated entities excluded", async () => {
  const ds = await openBidsDataset(
    files([
      file(
        "task-rest_bold.json",
        '{\n    "EchoTime": 0.040,\n    "RepetitionTime": 1.0\n}',
      ),
      file(
        "sub-01/func/sub-01_task-rest_acq-longtr_bold.json",
        '{\n    "RepetitionTime": 3.0\n}',
      ),
      file("task-other_bold.json", { EchoTime: 9 }),
    ]),
  );
  assert.equal(bidsVersion, "1.11.2");
  const r = await ds.metadata(target);
  assert.equal(r.data.EchoTime, 0.04);
  assert.equal(r.data.RepetitionTime, 3);
  assert.deepEqual(
    r.sidecars.map((x) => x.path),
    [
      "task-rest_bold.json",
      "sub-01/func/sub-01_task-rest_acq-longtr_bold.json",
    ],
  );
  assert.equal(
    new TextDecoder().decode(r.sidecars[0].raw),
    '{\n    "EchoTime": 0.040,\n    "RepetitionTime": 1.0\n}',
  );
  assert.deepEqual(r.origins.RepetitionTime, {
    path: r.sidecars[1].path,
    overridden: ["task-rest_bold.json"],
  });
  assert.equal(r.origins.EchoTime.path, "task-rest_bold.json");
  await ds.close();
});
test("same-level applicable sidecars fail before content reads, including disjoint keys", async () => {
  let reads = 0;
  const ds = await openBidsDataset(
    files([
      file("bold.json", { EchoTime: 0.1 }),
      {
        path: "task-rest_bold.json",
        source: {
          size: 2,
          async read() {
            reads++;
            return enc.encode("{}");
          },
        },
      },
    ]),
  );
  await assert.rejects(ds.metadata(target), error("ambiguous"));
  assert.equal(reads, 0);
  await ds.close();
});
test("inheritance is shallow and preserves custom metadata with per-key chains", async () => {
  const ds = await openBidsDataset(
    files([
      file("bold.json", { Custom: { a: 1, b: 2 }, EchoTime: 0.1 }),
      file("sub-01/sub-01_bold.json", { Custom: { b: 3 } }),
      file("sub-01/func/sub-01_task-rest_acq-longtr_bold.json", {
        Custom: { c: null },
      }),
    ]),
  );
  const r = await ds.metadata(target);
  assert.deepEqual({ ...r.data.Custom }, { c: null });
  assert.deepEqual(r.origins.Custom.overridden, [
    "bold.json",
    "sub-01/sub-01_bold.json",
  ]);
  assert.ok(r.sidecars.every((s) => s.unknownFields.includes("Custom")));
  assert.ok(Object.isFrozen(r.data.Custom));
  r.sidecars[0].raw.fill(0);
  assert.equal(r.data.EchoTime, 0.1);
  await ds.close();
});
test("entity values match exactly: plus labels and zero-padded indices remain lexical", async () => {
  const path = "sub-1/anat/sub-1_acq-6p+s2_run-01_T2w.nii.gz";
  const ds = await openBidsDataset([
    file("dataset_description.json", description),
    file(path, ""),
    file("acq-6p_T2w.json", { EchoTime: 0.1 }),
    file("run-1_T2w.json", { EchoTime: 0.2 }),
    file("T2w.json", { EchoTime: 0.3 }),
  ]);
  const r = await ds.metadata(path);
  assert.equal(r.data.EchoTime, 0.3);
  assert.equal(r.entities.run, "01");
  assert.equal(r.entities.acq, "6p+s2");
  await ds.close();
});
test("nearest simple sidecar replaces higher .bvec and never reads binary or table content", async () => {
  let reads = 0;
  const ds = await openBidsDataset(
    files([
      file("bold.bvec", "root"),
      {
        path: "sub-01/sub-01_bold.bvec",
        source: {
          size: 999999999,
          async read() {
            reads++;
            throw Error("never");
          },
        },
      },
    ]),
  );
  assert.equal(ds.associated(target, ".bvec"), "sub-01/sub-01_bold.bvec");
  assert.equal(ds.associated(target, ".bval"), undefined);
  assert.equal(reads, 0);
  assert.throws(() => ds.associated(target, ".json"), error("input"));
  await ds.close();
});
test("simple sidecar same-level ambiguity is not silently resolved by filename specificity", async () => {
  const ds = await openBidsDataset(
    files([file("bold.bval", "a"), file("task-rest_bold.bval", "b")]),
  );
  assert.throws(() => ds.associated(target, ".bval"), error("ambiguous"));
  await ds.close();
});
test("named dataset links are descriptors only: relative paths, file URIs and DOI remain explicit", async () => {
  const ds = await openBidsDataset(
    files([], {
      ...description,
      DatasetLinks: {
        deriv: "derivatives/test",
        phantom: "file:///data/phantoms",
        remote: "doi:10.1234/example",
      },
    }),
  );
  assert.deepEqual(ds.reference("bids::" + target), {
    kind: "local",
    dataset: "",
    path: target,
    exists: true,
  });
  assert.equal(
    ds.reference("bids::sub-missing/anat/sub-missing_T1w.nii").exists,
    false,
  );
  for (const name of ["deriv", "phantom", "remote"])
    assert.deepEqual(ds.reference("bids:" + name + ":" + target), {
      kind: "linked",
      dataset: name,
      base: ds.description.data.DatasetLinks[name],
      path: target,
    });
  assert.throws(() => ds.reference("bids:unknown:" + target), error("missing"));
  await ds.close();
});
test("nested datasets are explicit inheritance boundaries", async () => {
  const nested = "derivatives/pipeline/" + target,
    ds = await openBidsDataset(
      files([
        file("bold.json", { EchoTime: 0.5 }),
        file("derivatives/pipeline/dataset_description.json", description),
        file(nested, ""),
      ]),
    );
  await assert.rejects(ds.metadata(nested), error("boundary"));
  assert.throws(() => ds.file(nested), error("boundary"));
  await ds.close();
});
test("non-BIDS names remain discoverable for explicit access without becoming sidecars", async () => {
  const ds = await openBidsDataset(
    files([
      file("README", "hello"),
      file("custom_label_bad-key_bold.json", "{}"),
    ]),
  );
  assert.ok(ds.unparsedPaths.includes("README"));
  assert.ok(ds.unparsedPaths.includes("custom_label_bad-key_bold.json"));
  const b = await ds.file("README").read(0, 5);
  assert.equal(new TextDecoder().decode(b), "hello");
  await ds.close();
});
for (const path of [
  "../a",
  "/a",
  "C:/a",
  "a\\b",
  "a//b",
  "a/./b",
  "a/../b",
  "a%2fb",
  "a?b",
  "a#b",
  "a\0b",
  "a/CON",
  "a/b.",
  "a/b ",
])
  test("unsafe portable path rejected: " + JSON.stringify(path), async () => {
    await assert.rejects(openBidsDataset([file(path, "")]), error("path"));
  });
test("filename parsing checks canonical entity order, duplicate keys, index syntax and folder scope", () => {
  assert.equal(parseBidsName(target).suffix, "bold");
  assert.equal(parseBidsName("bold.nii.gz").extension, ".nii.gz");
  for (const path of [
    "task-rest_sub-01_bold.nii",
    "sub-01_sub-01_bold.nii",
    "sub-01_run-x_bold.nii",
    "sub-01/func/bold.json",
    "sub-01/func/sub-02_bold.nii",
    "sub-01_zunknown-a_bold.nii",
  ])
    assert.throws(() => parseBidsName(path), error("path"));
});
test("duplicate files, case-only directories, and file/directory collisions reject in either order", async () => {
  for (const list of [
    [file("a", ""), file("a", "")],
    [file("sub-01/a", ""), file("SUB-01/b", "")],
    [file("a", ""), file("a/b", "")],
    [file("a/b", ""), file("a", "")],
  ])
    await assert.rejects(openBidsDataset(list), error("collision"));
});
test("missing root description and input/capacity bounds fail predictably", async () => {
  await assert.rejects(openBidsDataset([file(target, "")]), error("missing"));
  await assert.rejects(openBidsDataset(null), error("input"));
  await assert.rejects(
    openBidsDataset(files(), { maxFiles: 1 }),
    error("bounds"),
  );
  await assert.rejects(
    openBidsDataset(files(), { maxPathBytes: 2 }),
    error("bounds"),
  );
  await assert.rejects(
    openBidsDataset(files(), { maxJsonBytes: 2 }),
    error("bounds"),
  );
  for (const key of [
    "maxFiles",
    "maxDepth",
    "maxValues",
    "timeoutMs",
    "maxTotalJsonBytes",
  ])
    await assert.rejects(
      openBidsDataset(files(), { [key]: 0 }),
      error("bounds"),
    );
});
test("total sidecar byte ceiling applies before the next read, without touching image payload", async () => {
  let reads = 0;
  const a = file("bold.json", { Custom: "a".repeat(100) }),
    b = {
      path: "sub-01/sub-01_bold.json",
      source: {
        size: a.source.size,
        async read() {
          reads++;
          throw Error();
        },
      },
    };
  const ds = await openBidsDataset(files([a, b]), {
    maxTotalJsonBytes: a.source.size + 10,
  });
  await assert.rejects(ds.metadata(target), error("bounds"));
  assert.equal(reads, 0);
  await ds.close();
});
for (const [name, json, code = "json"] of [
  ["duplicate", '{"EchoTime":.1,"EchoTime":.2}'],
  ["duplicate valid number", '{"EchoTime":0.1,"EchoTime":0.2}'],
  ["trailing", '{"EchoTime":0.1} other'],
  ["trailing comma", '{"EchoTime":0.1,}'],
  ["leading zero", '{"Custom":01}'],
  ["nonfinite", '{"Custom":1e999}'],
  ["unsafe integer", '{"Custom":9007199254740993}'],
  ["fraction rounds integer", '{"Custom":1.0000000000000001}'],
  ["surrogate", '{"Custom":"\\ud800"}'],
  ["BOM", "\ufeff{}"],
  ["number type", '{"EchoTime":"two"}', "schema"],
  ["null known", '{"EchoTime":null}', "schema"],
  ["negative seconds", '{"EchoTime":-1}', "schema"],
  ["enum", '{"PhaseEncodingDirection":"x"}', "schema"],
  ["wrong shape", '{"AcquisitionVoxelSize":[1,2]}', "schema"],
  ["nonobject", "[]", "schema"],
])
  test("strict JSON/known shape: " + name, async () => {
    const ds = await openBidsDataset(files([file("bold.json", json)]));
    await assert.rejects(ds.metadata(target), error(code));
    await ds.close();
  });
test("strict JSON handles escaped duplicate keys, prototype keys, CRLF, signed zero and raw Unicode", async () => {
  const ds = await openBidsDataset(
    files([
      file(
        "bold.json",
        '{\r\n"Custom": {"__proto__":{"kept":true},"signed":-0,"text":"µ \\u2764"}}',
      ),
    ]),
  );
  const r = await ds.metadata(target);
  assert.equal(r.data.Custom.__proto__.kept, true);
  assert.equal(Object.getPrototypeOf(r.data.Custom), null);
  assert.ok(Object.is(r.data.Custom.signed, -0));
  assert.equal(r.data.Custom.text, "µ ❤");
  await ds.close();
  const bad = await openBidsDataset(
    files([file("bold.json", '{"Custom":1,"\\u0043ustom":2}')]),
  );
  await assert.rejects(bad.metadata(target), error("json"));
  await bad.close();
});
test("invalid UTF-8 and duplicate/depth/value capacity fail with value-free errors", async () => {
  const ds = await openBidsDataset(
    files([{ path: "bold.json", source: binaryFile(new Uint8Array([0xff])) }]),
  );
  await assert.rejects(ds.metadata(target), error("json"));
  await ds.close();
  for (const [json, opts] of [
    ['{"Custom":[[[1]]]}', { maxDepth: 2 }],
    ['{"Custom":[1,2,3]}', { maxValues: 5 }],
  ]) {
    const ds = await openBidsDataset(files([file("bold.json", json)]), opts);
    await assert.rejects(ds.metadata(target), error("bounds"));
    await ds.close();
  }
});
test("dataset required metadata, derivative provenance and DatasetLinks reserved empty key", async () => {
  for (const desc of [
    { Name: "x" },
    { ...description, BIDSVersion: "latest" },
    { ...description, DatasetType: "derivative" },
    { ...description, GeneratedBy: [{ Version: "1" }] },
    { ...description, DatasetLinks: { "": "a" } },
  ])
    await assert.rejects(openBidsDataset(files([], desc)), error("schema"));
  const ds = await openBidsDataset(
    files([], {
      ...description,
      DatasetType: "derivative",
      GeneratedBy: [
        {
          Name: "test",
          Container: { Type: "docker", Tag: "test:1", URI: "urn:test" },
        },
      ],
      SourceDatasets: [
        { URL: "https://example.invalid/dataset", Version: "1" },
      ],
    }),
  );
  assert.equal(ds.description.data.GeneratedBy[0].Container.Type, "docker");
  await ds.close();
});
test("BIDS URI parsing rejects traversal, queries, fragments, unknown schemes and absolute paths", async () => {
  const ds = await openBidsDataset(files());
  for (const uri of [
    "bids::../a",
    "bids::/a",
    "bids::a?x",
    "bids::a#x",
    "bids::a%2fb",
    "https://example.invalid",
    "bids:/a",
    "bids::",
    "bids://host:a",
  ])
    assert.throws(() => ds.reference(uri), error("path"));
  await ds.close();
});
test("range adapters return exact owned bytes and late reads are fenced on close", async () => {
  let finish;
  const ds = await openBidsDataset(
    files([
      {
        path: "data.bin",
        source: { size: 2, read: () => new Promise((r) => (finish = r)) },
      },
    ]),
  );
  const source = ds.file("data.bin"),
    pending = source.read(0, 2);
  await ds.close();
  finish(new Uint8Array([1, 2]));
  await assert.rejects(pending, error("closed"));
  assert.throws(() => ds.file(target), error("closed"));
  await assert.rejects(ds.metadata(target), error("closed"));
});
test("one pending JSON read, abort cancels logical dataset and rejects noncooperative late results", async () => {
  let finish, started;
  const ready = new Promise((r) => (started = r)),
    ds = await openBidsDataset(
      files([
        {
          path: "bold.json",
          source: {
            size: 2,
            read: () => {
              started();
              return new Promise((r) => (finish = r));
            },
          },
        },
      ]),
    );
  const controller = new AbortController(),
    pending = ds.metadata(target, { signal: controller.signal });
  await ready;
  await assert.rejects(ds.metadata(target), error("busy"));
  controller.abort();
  await assert.rejects(pending, error("aborted"));
  assert.equal(ds.closed, true);
  finish(enc.encode("{}"));
  await ds.close();
});
test("initialization abort and read deadline close without waiting for a noncooperative source", async () => {
  const abort = new AbortController();
  abort.abort();
  await assert.rejects(
    openBidsDataset(files(), { signal: abort.signal }),
    error("aborted"),
  );
  const ds = await openBidsDataset(
    files([
      {
        path: "bold.json",
        source: { size: 2, read: () => new Promise(() => {}) },
      },
    ]),
    { timeoutMs: 20 },
  );
  await assert.rejects(ds.metadata(target), error("timeout"));
  assert.equal(ds.closed, true);
});
test("browser directory selection strips only an explicit root and enforces file bounds", async () => {
  const a = new File([JSON.stringify(description)], "dataset_description.json");
  Object.defineProperty(a, "webkitRelativePath", {
    value: "chosen/dataset_description.json",
  });
  const ds = await openBidsDataset(bidsBrowserFiles([a], "chosen"));
  assert.equal(ds.description.data.Name, description.Name);
  await ds.close();
  assert.throws(() => bidsBrowserFiles([a], "other"), error("path"));
  assert.throws(() => bidsBrowserFiles([a, a], "chosen", 1), error("bounds"));
});
test("image data is read only by explicit NIfTI composition, retaining voxel native bytes", async () => {
  const bytes = new Uint8Array(354),
    v = new DataView(bytes.buffer);
  v.setInt32(0, 348, true);
  v.setInt16(40, 1, true);
  v.setInt16(42, 1, true);
  v.setInt16(70, 4, true);
  v.setInt16(72, 16, true);
  v.setFloat32(108, 352, true);
  bytes.set([110, 43, 49, 0], 344);
  v.setInt16(352, 1234, true);
  let imageReads = 0;
  const source = binaryFile(bytes),
    ds = await openBidsDataset([
      file("dataset_description.json", description),
      file("bold.json", { EchoTime: 0.03 }),
      {
        path: target,
        source: {
          size: bytes.length,
          async read(...args) {
            imageReads++;
            return source.read(...args);
          },
        },
      },
    ]);
  const metadata = await ds.metadata(target);
  assert.equal(imageReads, 0);
  assert.equal(metadata.data.EchoTime, 0.03);
  const recording = await openNifti({ ...ds.file(target), async close() {} }),
    block = await recording.readVoxels({ count: 1 });
  assert.equal(niftiValues(block).values[0], 1234);
  assert.ok(imageReads > 0);
  await recording.close();
  await ds.close();
});
test("common setup/getImaging/finite stream and wire transport retain typed metadata/raw/provenance", async () => {
  const device = createHealthApi({ dataset: bidsDevice() }).device("dataset");
  await device.setup(files([file("bold.json", { EchoTime: 0.03 })]));
  const r = await device.getImaging({ path: target });
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging.data.EchoTime, 0.03);
  const round = decodeHealthWire(encodeHealthWire(r.data.imaging));
  assert.equal(round.origins.EchoTime.path, "bold.json");
  assert.ok(round.sidecars[0].raw instanceof Uint8Array);
  let count = 0;
  for await (const result of device.stream("imaging", [
    { path: target },
    { path: target },
  ])) {
    assert.equal(result.data.imaging.data.EchoTime, 0.03);
    count++;
  }
  assert.equal(count, 2);
  assert.equal(device.specific, undefined);
  await device.disconnect();
  assert.equal(device.api.connection().closed, true);
});
