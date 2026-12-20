import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  parseSysmexCnMessage as parse,
  sysmexCnResultViews as views,
  sysmexCnResults,
} from "../dist/clinical/sysmex-cn.js";
import { cnApplication, cnResult } from "./fixtures/sysmex-cn.mjs";
const facts = JSON.parse(
  await readFile(
    new URL("../src/integrations/sysmex-cn/references.json", import.meta.url),
    "utf8",
  ),
);
const select = (rs) =>
  views(parse(cnApplication("CN-6500", rs), { model: "CN-6500" }));
test("all20platelet evaluations preserve native value/unit/code/clock with literal frozen references", () => {
  const rs = facts.evaluations.map((p, i) =>
      cnResult({
        2: String(i + 1),
        3: "^^^^" + p.parameter + "^^A",
        4: p.format.replaceAll("#", "-"),
        5: "native-not-reference",
        13: "20261101010000",
      }),
    ),
    out = select(rs);
  assert.equal(out.length, 20);
  assert.ok(out.every((r) => r.kind === "platelet-evaluation"));
  for (let i = 0; i < out.length; i++) {
    assert.equal(out[i].reference.unit, facts.evaluations[i].unit);
    assert.equal(out[i].result.native.units.raw, "native-not-reference");
    assert.equal(out[i].result.test.code, "");
    assert.equal(Object.isFrozen(out[i].reference), true);
    assert.equal(Object.isFrozen(out[i].reference.pages), true);
  }
  assert.equal(
    out.find((r) => r.parameter === "~APAL").reference.scope,
    "sample-calculation",
  );
  assert.equal(out.find((r) => r.parameter === "~AUC/sec").reference.unit, "%");
});
test("all146defaultcode+name references match independently of native units and immuno is model-gated", () => {
  const rs = facts.assays.map((p, i) =>
      cnResult({
        2: String(i + 1),
        3: "^^^" + p.code + "^" + p.parameter + "^^9",
        5: "actual-unit",
      }),
    ),
    out = select(rs);
  assert.equal(out.length, 146);
  assert.ok(out.every((r) => r.kind === "default-assay"));
  assert.equal(out.find((r) => r.code === "222").reference.parameter, "XII %");
  assert.equal(
    out.find((r) => r.code === "A52").reference.parameter,
    "HIT IgGs U/mL",
  );
  const ordinary = views(
    parse(cnApplication("CN-3000", rs), { model: "CN-3000" }),
  );
  assert.equal(ordinary.length, 134);
  assert.ok(ordinary.every((r) => r.reference.family === "coagulation"));
  assert.equal(select([cnResult({ 3: "^^^041^PT R^^9" })]).length, 0);
  assert.equal(out[0].result.native.units.raw, "actual-unit");
});
test("native repeated codes,unknown evaluations and remapped assays are not merged or discarded", () => {
  const rs = [
      cnResult({ 3: "^^^676^~APAL^^9" }),
      cnResult({ 3: "^^^^~APAL^^9" }),
      cnResult({ 3: "^^^676^~future^^A" }),
      cnResult({ 3: "^^^ZZZ^Future native^^9" }),
    ],
    message = parse(cnApplication("CN-6500", rs), { model: "CN-6500" }),
    out = views(message);
  assert.equal(out.length, 3);
  assert.equal(sysmexCnResults(message).length, 4);
  assert.deepEqual(
    out.map((r) => r.result.recordIndex),
    [3, 4, 5],
  );
  assert.equal(out[2].kind, "unknown-evaluation");
});
test("MDA references retain source masks and US omission is advisory rather than inferred region", () => {
  const out = select(
    facts.mda.map((p) =>
      cnResult({
        3: "^^^040^" + p.parameter + "^^A",
        4: p.format.replaceAll("#", "*"),
        5: "",
        13: "validation-native",
      }),
    ),
  );
  assert.equal(out.length, 3);
  assert.ok(out.every((r) => r.kind === "mda-reference"));
  assert.equal(
    out.find((r) => r.parameter === "SR").reference.usDestinationOutput,
    false,
  );
  assert.equal(out[0].result.native.completedTime.raw, "validation-native");
});
test("all7image references and four mixing labels remain exact strings without path or curve decoding", () => {
  const labels = [...facts.imageParameters, ...facts.mixingReferences],
    out = select(
      labels.map((parameter) =>
        cnResult({
          3: "^^^^" + parameter,
          4: "PNG&R&..&R&image.Png",
          13: "native-time",
        }),
      ),
    );
  assert.equal(out.length, 11);
  assert.equal(out.filter((r) => r.kind === "image-reference").length, 7);
  assert.equal(out[6].path, "PNG&R&..&R&image.Png");
  assert.equal(out.filter((r) => r.kind === "mixing-reference").length, 4);
});
test("cross-mixing points use native I/D status and dilution values without grouping or recalculation", () => {
  const out = select(
    ["I", "D"].map((s) =>
      cnResult({
        3: "^^^041^PT sec^33.33^A",
        9: s,
        13: s === "I" ? "" : "native-time",
      }),
    ),
  );
  assert.deepEqual(
    out.map((r) => r.kind),
    ["mixing-point", "mixing-point"],
  );
  assert.deepEqual(
    out.map((r) => r.phase),
    ["immediate", "delayed"],
  );
  assert.equal(out[0].result.test.dilutionRatio, "33.33");
  assert.equal(out[0].result.native.completedTime.raw, "");
});
