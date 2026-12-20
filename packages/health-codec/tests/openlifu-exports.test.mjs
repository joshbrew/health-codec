import test from "node:test";
import assert from "node:assert/strict";
import {
  parseOpenLifuExport as parse,
  iterateOpenLifuLog,
  openLifuExportDevice,
} from "../dist/files/openlifu.js";
import { createHealthApi } from "../dist/api/index.js";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const parserBuild = await build({
  entryPoints: [
    fileURLToPath(new URL("../src/files/json.ts", import.meta.url)),
  ],
  bundle: true,
  write: false,
  format: "esm",
  platform: "neutral",
});
const { parseBoundedJson } = await import(
  "data:text/javascript;base64," +
    Buffer.from(parserBuild.outputFiles[0].contents).toString("base64")
);
const identity = {
  matrix: [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1],
  ],
  units: "mm",
};
test("all10 explicit native export kinds retain unknown fields and exact source text without applying defaults", () => {
  for (const kind of [
    "run",
    "session",
    "protocol",
    "solution",
    "subject",
    "user",
    "volume",
    "photoscan",
    "transducer",
    "index",
  ]) {
    const text =
      kind === "index"
        ? ' {"run_ids":[],"future":1} '
        : ' {"future":{"x":false}}\n';
    const d = parse(kind, text);
    assert.equal(d.kind, kind);
    assert.equal(d.raw, text);
    assert.deepEqual(
      Object.keys(d.native).sort(),
      kind === "index" ? ["future", "run_ids"] : ["future"],
    );
    assert.equal(Object.isFrozen(d), true);
    assert.equal(Object.isFrozen(d.native), true);
    assert.equal(Object.getPrototypeOf(d.native), null);
  }
  assert.throws(() => parse("detect", "{}"), { code: "input" });
  assert.equal(
    parse("run", '{"id":null,"success_flag":false,"note":" a\\n b "}').native
      .success_flag,
    false,
  );
});
test("session preserves ISO text,point/transform units,tracking approvals and false virtual-fit flags", () => {
  const native = {
    id: "s",
    date_created: "2026-10-31T01:30:00",
    date_modified: "2026-10-31T01:30:00-07:00",
    array_transform: identity,
    targets: [{ position: [1, 2, 3], dims: ["x", "y", "z"], units: "cm" }],
    markers: [],
    virtual_fit_results: { target: [[false, identity]] },
    transducer_tracking_results: [
      {
        photoscan_id: "p",
        transducer_to_volume_transform: identity,
        photoscan_to_volume_transform: identity,
        transducer_to_volume_tracking_approved: false,
        photoscan_to_volume_tracking_approved: true,
      },
    ],
  };
  const d = parse("session", JSON.stringify(native));
  assert.equal(d.native.date_created, native.date_created);
  assert.equal(d.native.targets[0].units, "cm");
  assert.equal(d.native.virtual_fit_results.target[0][0], false);
  assert.equal(
    d.native.transducer_tracking_results[0]
      .transducer_to_volume_tracking_approved,
    false,
  );
  assert.equal(d.references.length, 0);
  for (const bad of [
    { array_transform: { matrix: [[1]] } },
    { targets: { id: "old-single-object" } },
    { volume: {} },
    { virtual_fit_results: { a: [[1, identity]] } },
    { transducer_tracking_results: [{ photoscan_id: 3 }] },
  ])
    assert.throws(() => parse("session", JSON.stringify(bad)), {
      code: "format",
    });
});
test("protocol handles Python nonfinite limits,unsafe native counts,raw spelling and method extensions", () => {
  const raw =
    '{"pulse":{"frequency":500000.0,"amplitude":-0.0,"duration":0.00002},"sequence":{"pulse_count":9007199254740993},"target_constraints":[{"min":-Infinity,"max":Infinity}],"param_constraints":{"MI":{"operator":"future-operator","warning_value":NaN}},"focal_pattern":{"class":"Custom","future":true}}';
  const d = parse("protocol", raw);
  assert.equal(d.raw, raw);
  assert.equal(d.native.pulse.frequency, 500000);
  assert.ok(Object.is(d.native.pulse.amplitude, -0));
  assert.equal(d.native.sequence.pulse_count, 9007199254740993n);
  assert.equal(d.native.target_constraints[0].min, -Infinity);
  assert.ok(Number.isNaN(d.native.param_constraints.MI.warning_value));
  assert.equal(d.native.focal_pattern.class, "Custom");
  assert.equal(d.native.focal_pattern.future, true);
  assert.throws(() => parse("protocol", '{"sequence":{"pulse_count":1.2}}'), {
    code: "format",
  });
  assert.throws(() => parse("protocol", '{"pulse":{"amplitude":null}}'), {
    code: "format",
  });
});
test("nonfinite mode is opt-in on the canonical shared parser;malformed tokens remain rejected", () => {
  const err = (code) => Object.assign(Error(code), { code });
  for (const text of ["NaN", "Infinity", "-Infinity"])
    assert.throws(() => parseBoundedJson(text, 100, 10, err), {
      code: "format",
    });
  for (const text of [
    "nan",
    "+Infinity",
    "-NaN",
    "Infinityx",
    "[NaN 1]",
    "[Infinity,]",
  ])
    assert.throws(() => parse("run", '{"future":' + text + "}"), {
      code: "format",
    });
  assert.ok(
    Number.isNaN(
      parseBoundedJson("NaN", 100, 10, err, { nonFinite: "number" }),
    ),
  );
});
test("known nested schemas reject wrong shapes without normalizing physical/range/approval values", () => {
  const good = {
    allowed_roles: ["research"],
    sim_setup: { x_extent: [2, -2], options: { engine: "custom" } },
    analysis_options: { param_constraints: { x: { error_value: [0, 1] } } },
    virtual_fit_options: {
      steering_limits: [
        [0, 1],
        [0, 1],
        [0, 1],
      ],
      top_n_candidates: 3,
    },
  };
  assert.equal(
    parse("protocol", JSON.stringify(good)).native.sim_setup.x_extent[0],
    2,
  );
  for (const bad of [
    { allowed_roles: "all" },
    { sim_setup: { options: { threads: 4 } } },
    { analysis_options: { mainlobe_aspect_ratio: [1, 2] } },
    { virtual_fit_options: { steering_limits: [[0, 1]] } },
    { param_constraints: { a: { warning_value: [1] } } },
    { target_constraints: [{ units: 3 }] },
  ])
    assert.throws(() => parse("protocol", JSON.stringify(bad)), {
      code: "format",
    });
  for (const [kind, bad] of [
    ["run", { success_flag: "yes" }],
    ["subject", { attrs: [] }],
    ["user", { roles: [1] }],
    ["volume", { data_filename: 12 }],
    ["photoscan", { photoscan_approved: 1 }],
    ["transducer", { module_invert: [0] }],
  ])
    assert.throws(() => parse(kind, JSON.stringify(bad)), { code: "format" });
});
test("transducer arrays retain rank,element fields,sensitivity tables and native model filenames", () => {
  const native = {
    id: "t",
    elements: [
      {
        index: 1,
        pin: 900,
        position: [0, 1, 2],
        orientation: [0, 0, 0],
        size: [1, 2],
        sensitivity: [[500000, 0.8]],
        units: "mm",
      },
    ],
    sensitivity: 1,
    standoff_transform: identity.matrix,
    registration_surface_filename: "surface.mesh",
    transducer_body_filename: null,
    module_invert: [false, true],
  };
  const d = parse("transducer", JSON.stringify(native));
  assert.equal(d.native.elements[0].pin, 900);
  assert.equal(d.references[0].relativePath, "surface.mesh");
  assert.equal(d.references.length, 1);
  assert.throws(
    () => parse("transducer", '{"elements":[{"position":[1,2]}]}'),
    { code: "format" },
  );
});
test("solution preserves arbitrary ndarray rank,nulls,approval flags and embedded simulation without decoding it", () => {
  const d = parse(
    "solution",
    '{"delays":[[1],[2]],"apodizations":[[[1]]],"target":null,"transducer":null,"approved":false,"simulation_result":"not silently decoded"}',
    { fileName: "s.json" },
  );
  assert.equal(d.native.approved, false);
  assert.equal(d.native.apodizations[0][0][0], 1);
  assert.equal(d.native.simulation_result, "not silently decoded");
  assert.deepEqual(d.references, [
    {
      field: "simulation_result",
      storage: "embedded-base64",
      format: "netcdf-unparsed",
    },
  ]);
  assert.throws(() => parse("solution", '{"simulation_result":{}}'), {
    code: "format",
  });
  assert.throws(() => parse("solution", '{"delays":["1"]}'), {
    code: "format",
  });
});
test("native companion uses first filename dot and never assumes existence or resolves Windows/relative paths", () => {
  const d = parse("solution", "{}", { fileName: "results/session.v2.json" });
  assert.equal(d.references[0].nativePath, "results/session.nc");
  assert.equal(d.references[0].relativePath, "results/session.nc");
  assert.equal(d.references[0].storage, "conventional-companion");
  assert.equal(parse("solution", "{}").references.length, 0);
  const win = parse("solution", "{}", { fileName: "C:\\dir.v2\\s.one.json" });
  assert.equal(win.references[0].nativePath, "C:\\dir.v2\\s.nc");
  assert.equal(win.references[0].relativePath, undefined);
});
test("all native binary paths remain unedited;unsafe paths lose only the optional relative-path hint", () => {
  for (const name of [
    "../secret.nii",
    "/data/a.nii",
    "C:\\a.nii",
    "https://example.com/a",
    "a%2fb.nii",
    "a b.nii",
    "a//b.nii",
    "./a.nii",
  ]) {
    const r = parse("volume", JSON.stringify({ data_filename: name }))
      .references[0];
    assert.equal(r.nativePath, name);
    assert.equal(r.relativePath, undefined);
  }
  const p = parse(
    "photoscan",
    '{"model_filename":"a/model.obj","texture_filename":"texture.png","mtl_filename":"a.mtl"}',
  );
  assert.equal(p.references.length, 3);
  assert.equal(p.references[0].relativePath, "a/model.obj");
  const s = parse(
    "solution",
    '{"transducer":{"transducer_body_filename":"body.stl"}}',
  );
  assert.equal(s.references[0].field, "transducer.transducer_body_filename");
});
test("ten database index keys preserve order,duplicates and empty lists,without fabricating missing IDs", () => {
  for (const key of [
    "protocol_ids",
    "user_ids",
    "subject_ids",
    "transducer_ids",
    "session_ids",
    "run_ids",
    "volume_ids",
    "solution_ids",
    "photoscan_ids",
    "reference_numbers",
  ])
    assert.deepEqual(
      parse("index", JSON.stringify({ [key]: ["b", "a", "b"] })).native[key],
      ["b", "a", "b"],
    );
  for (const raw of [
    "{}",
    '{"ids":[]}',
    '{"run_ids":[],"session_ids":[]}',
    '{"run_ids":[1]}',
  ])
    assert.throws(() => parse("index", raw), { code: "format" });
});
test("byte,value,depth limits and strict Unicode/duplicate-key boundaries reject before unbounded allocations", () => {
  assert.throws(() => parse("run", '{"a":"é"}', { maxBytes: 9 }), {
    code: "capacity",
  });
  assert.equal(parse("run", "{}", { maxBytes: 2, maxValues: 1 }).raw, "{}");
  assert.throws(() => parse("run", '{"a":[[]]}', { maxDepth: 1 }), {
    code: "capacity",
  });
  assert.throws(() => parse("run", '{"a":1}', { maxValues: 2 }), {
    code: "capacity",
  });
  for (const raw of [
    '{"note":1,"note":2}',
    '{"a":"\\ud800"}',
    '{"a":01}',
    '{"a":1e999}',
    "[]",
    "null",
    "{} trailing",
  ])
    assert.throws(() => parse("run", raw), { code: "format" });
  for (const o of [
    { maxBytes: 0 },
    { maxValues: null },
    { maxDepth: 129 },
    { fileName: "" },
    { fileName: "path/" },
    { maxBytes: 1, other: true },
    {
      get maxBytes() {
        throw Error("getter executed");
      },
    },
  ])
    assert.throws(() => parse("run", "{}", o));
  const p = parse("run", '{"__proto__":{"polluted":true},"constructor":1}');
  assert.equal({}.polluted, undefined);
  assert.equal(p.native.__proto__.polluted, true);
});
test("opaque operational logs preserve CRLF,LF,CR,blank lines and final unterminated text lazily", () => {
  const raw = "first\r\n\r\nthird\nfourth\rlast",
    lines = [...iterateOpenLifuLog(raw)];
  assert.equal(lines.map((x) => x.text + x.eol).join(""), raw);
  assert.deepEqual(
    lines.map((x) => x.line),
    [1, 2, 3, 4, 5],
  );
  assert.equal(lines[1].text, "");
  assert.equal(lines.at(-1).eol, "");
  assert.deepEqual([...iterateOpenLifuLog("")], []);
  assert.equal([...iterateOpenLifuLog("x\n")].length, 1);
  const limited = iterateOpenLifuLog("a\nb\n", { maxLines: 1 });
  assert.equal(limited.next().value.text, "a");
  assert.throws(() => limited.next(), { code: "capacity" });
  assert.throws(() => [...iterateOpenLifuLog("é", { maxBytes: 1 })], {
    code: "capacity",
  });
});
test("finite common file handle retains concrete run fields and releases its document on disconnect", async () => {
  const def = openLifuExportDevice("run"),
    d = createHealthApi({ run: def }).device("run");
  await d.start({ text: '{"success_flag":false,"note":"native note"}' });
  const r = await d.getEvents();
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.success_flag, false);
  assert.equal(r.raw.raw, '{"success_flag":false,"note":"native note"}');
  assert.equal(d.api.connection().document.native.note, "native note");
  let n = 0;
  for await (const v of d.stream("events")) {
    assert.equal(v.data.events.note, "native note");
    n++;
  }
  assert.equal(n, 1);
  const c = d.api.connection();
  await d.disconnect();
  assert.equal(c.closed, true);
  assert.throws(() => c.document, { code: "closed" });
  assert.equal(def.getPpg, undefined);
  const p = createHealthApi({
    protocol: openLifuExportDevice("protocol"),
  }).device("protocol");
  await assert.rejects(p.start({ text: "{}", fileName: "remote-retarget" }));
});
