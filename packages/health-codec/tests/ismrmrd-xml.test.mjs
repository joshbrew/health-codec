import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  parseIsmrmrdExperimentXml as parse,
  parseIsmrmrdImageMeta as meta,
  ismrmrdMetaValues as strings,
  ismrmrdMetaAttribute as attr,
  ismrmrdExperimentEncoding,
  IsmrmrdXmlError,
  ismrmrdXmlNamespace as ns,
} from "../dist/clinical/ismrmrd-xml.js";
import { decodeIsmrmrdMessage } from "../dist/clinical/ismrmrd.js";
const full = await readFile(
  new URL("./fixtures/ismrmrd-header.xml", import.meta.url),
  "utf8",
);
const space =
  "<matrixSize><x>1</x><y>1</y><z>1</z></matrixSize><fieldOfView_mm><x>1</x><y>1</y><z>1</z></fieldOfView_mm>";
const enc = `<encoding><encodedSpace>${space}</encodedSpace><reconSpace>${space}</reconSpace><encodingLimits/><trajectory>other</trajectory></encoding>`;
const minimum = `<ismrmrdHeader xmlns="${ns}"><experimentalConditions><H1resonanceFrequency_Hz>1</H1resonanceFrequency_Hz></experimentalConditions>${enc}</ismrmrdHeader>`;
const wrap = (name, values) =>
  `<meta><name>${name}</name>${values.map((v) => `<value>${v}</value>`).join("")}</meta>`;
const image = (...entries) => `<ismrmrdMeta>${entries.join("")}</ismrmrdMeta>`;
const rejects = (promise, code) =>
  assert.rejects(
    promise,
    (e) =>
      e instanceof IsmrmrdXmlError &&
      (!code || e.code === code) &&
      e.message === `ISMRMRD XML ${e.code}`,
  );

test("complete independently authored header covers all36 named schema types and exact integers", async () => {
  const h = await parse(full),
    d = h.data,
    e = d.encoding[0];
  assert.equal(h.rawXml, full);
  assert.equal(new TextDecoder().decode(h.raw), full);
  assert.equal(d.version, 9007199254740993n);
  assert.equal(d.studyInformation.accessionNumber, -9223372036854775808n);
  assert.equal(d.acquisitionSystemInformation.receiverChannels, 65535);
  assert.equal(d.subjectInformation.patientName, "Research & Test");
  assert.equal(d.subjectInformation.patientWeight_kg, Math.fround(70.1));
  assert.equal(d.studyInformation.studyTime, "00:00:00.000+14:00");
  assert.equal(d.studyInformation.studyDate, "2004-02-29");
  assert.ok(Object.is(d.measurementInformation.relativeTablePosition.x, -0));
  assert.equal(d.measurementInformation.relativeTablePosition.y, Infinity);
  assert.ok(Number.isNaN(d.measurementInformation.relativeTablePosition.z));
  assert.equal(
    e.parallelImaging.multiband.calibration_encoding,
    18446744073709551615n,
  );
  assert.equal(e.trajectoryDescription.userParameterString[0].value, "a < b");
  assert.equal(e.encodingLimits.slice.minimum, 0);
  assert.deepEqual(d.sequenceParameters.TR, [1000, 2000]);
  assert.equal(d.sequenceParameters.diffusion[0].gradientDirection.rl, 1);
  assert.equal(d.userParameters.userParameterBase64[0].value, "Y Q==");
  assert.deepEqual(
    d.waveformInformation[0].userParameters.userParameterLong,
    [],
  );
  assert.equal(h.extensions.length, 0);
  assert.equal(
    h.tree.attributes
      .find((a) => a.localName === "schemaLocation")
      .value.includes("never-fetch"),
    true,
  );
});
test("minimum required structures, repeated arrays, multi-encoding order and empty XSD defaults", async () => {
  const d = (await parse(minimum.replace(enc, enc + enc))).data;
  assert.equal(d.encoding.length, 2);
  assert.deepEqual(d.waveformInformation, []);
  assert.equal(d.version, undefined);
  assert.deepEqual(Object.keys(d.encoding[0].encodingLimits), []);
  const h = await parse(minimum.replace("<x>1</x>", "<x><![CDATA[]]></x>"));
  assert.equal(h.data.encoding[0].encodedSpace.matrixSize.x, 1);
  await rejects(parse(minimum.replace("<x>1</x>", "")), "schema");
});
test("required fields, sequence order, all-group freedom and finite multiplicity", async () => {
  await rejects(parse(minimum.replace(enc, "")), "schema");
  await rejects(
    parse(minimum.replace("<trajectory>other</trajectory>", "")),
    "schema",
  );
  await rejects(
    parse(
      minimum.replace(
        "<trajectory>other</trajectory>",
        "<trajectory>other</trajectory><trajectory>other</trajectory>",
      ),
    ),
    "schema",
  );
  await rejects(
    parse(
      full
        .replace("<version>9007199254740993</version>", "")
        .replace("</encoding>", "</encoding><version>1</version>"),
    ),
    "schema",
  );
  const waveform =
    "<waveformInformation><waveformName>x</waveformName><waveformType>pulse</waveformType><userParameters/></waveformInformation>";
  assert.equal(
    (
      await parse(
        minimum.replace(
          "</ismrmrdHeader>",
          waveform.repeat(32) + "</ismrmrdHeader>",
        ),
      )
    ).data.waveformInformation.length,
    32,
  );
  await rejects(
    parse(
      minimum.replace(
        "</ismrmrdHeader>",
        waveform.repeat(33) + "</ismrmrdHeader>",
      ),
    ),
    "schema",
  );
});
test("namespace prefixes resolve exactly; foreign same-name fields cannot impersonate required data", async () => {
  const prefixed = minimum
    .replace(/<(\/?)([A-Za-z_][\w]*)/g, "<$1m:$2")
    .replace(`xmlns="${ns}"`, `xmlns:m="${ns}"`);
  assert.equal(
    (await parse(prefixed)).data.experimentalConditions.H1resonanceFrequency_Hz,
    1n,
  );
  await rejects(parse(minimum.replace(ns, "urn:wrong")), "schema");
  await rejects(
    parse(minimum.replace("<trajectory>", '<trajectory xmlns="urn:wrong">')),
    "schema",
  );
  await rejects(
    parse(minimum.replace("<trajectory>", '<trajectory xmlns="urn:wrong">'), {
      unknownElements: "preserve",
    }),
    "schema",
  );
});
test("explicit extension preservation retains namespace, attributes, order and raw XML without prototype pollution", async () => {
  const extension =
    '<v:__proto__ xmlns:v="urn:vendor" v:unit="native"><v:data>secret-synthetic</v:data></v:__proto__>';
  const x = minimum.replace("</encoding>", extension + "</encoding>");
  await rejects(parse(x), "schema");
  const h = await parse(x, { unknownElements: "preserve" });
  assert.equal(h.extensions[0].node.namespaceURI, "urn:vendor");
  assert.deepEqual(h.extensions[0].path, [
    "ismrmrdHeader",
    "encoding",
    "v:__proto__",
  ]);
  assert.equal(h.extensions[0].node.attributes[1].namespaceURI, "urn:vendor");
  assert.equal(h.rawXml, x);
  assert.equal(Object.getPrototypeOf(h.data), null);
  assert.equal({}.polluted, undefined);
});
test("all numeric scalar widths, strict decimal syntax and enum restrictions", async () => {
  for (const value of [
    "9223372036854775808",
    "-9223372036854775809",
    "0x10",
    "1.0",
    "1e2",
    "9".repeat(100000),
  ])
    await rejects(
      parse(minimum.replace(">1</H1", ">" + value + "</H1")),
      "value",
    );
  for (const value of ["-1", "65536", "1.1"])
    await rejects(
      parse(minimum.replace("<x>1</x>", `<x>${value}</x>`)),
      "value",
    );
  await rejects(
    parse(full.replace("18446744073709551615", "18446744073709551616")),
    "value",
  );
  await rejects(parse(full.replace("4294967295", "4294967296")), "value");
  await rejects(
    parse(full.replace("<patientPosition>HFS", "<patientPosition>supine")),
    "value",
  );
  await rejects(
    parse(full.replace("<waveformType>ecg", "<waveformType>EEG")),
    "value",
  );
  await rejects(
    parse(full.replace("<patientGender>O", "<patientGender>X")),
    "value",
  );
  assert.equal(
    (await parse(minimum.replace(">1</H1", "> +0001 </H1"))).data
      .experimentalConditions.H1resonanceFrequency_Hz,
    1n,
  );
});
test("float32/double lexical values, overflow and original XML lexemes stay distinct", async () => {
  const h = await parse(
    full.replace("<systemFieldStrength_T>3", "<systemFieldStrength_T>1e999"),
  );
  assert.equal(
    h.data.acquisitionSystemInformation.systemFieldStrength_T,
    Infinity,
  );
  for (const value of ["Infinity", "+INF", "0x1", "nan", "1,2", ""])
    await rejects(
      parse(
        full.replace(
          "<systemFieldStrength_T>3",
          `<systemFieldStrength_T>${value}`,
        ),
      ),
      "value",
    );
  assert.equal(
    (await parse(full)).data.userParameters.userParameterDouble[0].value,
    -Infinity,
  );
});
test("calendar/time validity, leap years, timezone bounds and no automatic timezone conversion", async () => {
  for (const value of [
    "1900-02-29",
    "0000-01-01",
    "02000-01-01",
    "2026-13-01",
    "2026-01-32",
    "2026-01-01+14:01",
  ])
    await rejects(parse(full.replace("2000-02-29Z", value)), "value");
  for (const value of [
    "24:00:00.1",
    "12:60:00",
    "12:00:60",
    "1:00:00",
    "12:00:00-15:00",
  ])
    await rejects(parse(full.replace("00:00:00.000+14:00", value)), "value");
  assert.equal(
    (await parse(full.replace("00:00:00.000+14:00", "24:00:00.000+14:00"))).data
      .studyInformation.studyTime,
    "24:00:00.000+14:00",
  );
  for (const value of ["2000-02-29+14:00", "-0400-02-29", "12000-02-29"])
    assert.equal(
      (await parse(full.replace("2000-02-29Z", value))).data.subjectInformation
        .patientBirthdate,
      value,
    );
});
test("base64 validates content/padding without decoding; scalar children and mixed text reject", async () => {
  for (const value of ["A===", "YQ=", "YR==", "YWJ=", "!!!!"])
    await rejects(parse(full.replace("Y Q==", value)), "value");
  await rejects(
    parse(minimum.replace("<trajectory>other", "<trajectory><x/>other")),
    "schema",
  );
  await rejects(
    parse(minimum.replace("<encoding>", "<encoding>mixed")),
    "schema",
  );
  assert.equal(
    (await parse(full.replace("Y Q==", ""))).data.userParameters
      .userParameterBase64[0].value,
    "",
  );
});
test("large bounded base64 values avoid regexp stack growth and preserve inert text", async () => {
  const value = "YWFh".repeat(100000);
  const h = await parse(full.replace("Y Q==", value));
  assert.equal(h.data.userParameters.userParameterBase64[0].value, value);
  await rejects(parse(full.replace("Y Q==", value + "A===")), "value");
});
test("exact owned bytes include Buffer view offsets, BOM, declarations and opt-in trailing NULs", async () => {
  const x = "\uFEFF" + full + "\0\0",
    b = Buffer.from("prefix" + x + "suffix"),
    view = b.subarray(6, b.length - 6);
  await rejects(parse(view), "xml");
  const pending = parse(view, { stripFinalNuls: true });
  view.fill(88);
  const h = await pending;
  assert.equal(h.rawXml, x);
  assert.equal(new TextDecoder("utf-8", { ignoreBOM: true }).decode(h.raw), x);
  assert.equal(h.data.subjectInformation.patientID, "synthetic");
  await rejects(parse(full + "\0inside"), "xml");
  await rejects(parse(full + "\ud800"), "xml");
  await rejects(parse(new Uint8Array([255])), "xml");
});
test("bounded bytes/depth/nodes and invalid options fail before unbounded projection", async () => {
  await rejects(parse(full, { maxBytes: 100 }), "bounds");
  await rejects(parse(full, { maxNodes: 10 }), "bounds");
  await rejects(parse(full, { maxDepth: 2 }), "bounds");
  for (const options of [
    { maxBytes: 0 },
    { maxBytes: 16777217 },
    { maxNodes: 100001 },
    { maxDepth: 65 },
    { maxNodes: NaN },
    { stripFinalNuls: "yes" },
    { unknownElements: "ignore" },
  ])
    await rejects(parse(full, options), "input");
  await rejects(meta("<ismrmrdMeta/>", { maxBytes: 1 }), "bounds");
  assert.equal((await meta("<ismrmrdMeta/>", { maxBytes: 32 })).data.length, 0);
  if (typeof SharedArrayBuffer !== "undefined")
    await rejects(parse(new Uint8Array(new SharedArrayBuffer(8))), "input");
});
test("DTD/entities, invalid XML, wrong encoding and multiple roots fail with sanitized diagnostics", async () => {
  for (const x of [
    '<!DOCTYPE ismrmrdHeader [<!ENTITY x "secret-synthetic">]>' + minimum,
    '<!DOCTYPE ismrmrdHeader SYSTEM "https://invalid.example">' + minimum,
    minimum.replace(">other<", ">&external;<"),
    minimum + minimum,
    minimum.slice(0, -10),
    full.replace("UTF-8", "UTF-16"),
    minimum.replace(">other<", ">\0<"),
  ])
    await rejects(parse(x), "xml");
  const controller = new AbortController();
  controller.abort();
  await rejects(parse(full, { signal: controller.signal }), "aborted");
  const pendingController = new AbortController();
  const promise = parse(full, { signal: pendingController.signal });
  pendingController.abort();
  await rejects(promise, "aborted");
});
test("dynamic xsi type/nil semantics reject and encoding selection requires an explicit valid index", async () => {
  const header = await parse(
    minimum.replace(
      enc,
      enc + enc.replace("<trajectory>other", "<trajectory>radial"),
    ),
  );
  assert.equal(ismrmrdExperimentEncoding(header, 1).trajectory, "radial");
  for (const n of [-1, 2, NaN, 1.5])
    assert.throws(
      () => ismrmrdExperimentEncoding(header, n),
      (e) => e.code === "bounds",
    );
  for (const key of ["type", "nil"])
    await rejects(
      parse(
        minimum.replace(
          "<encoding>",
          `<encoding xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:${key}="true">`,
        ),
      ),
      "schema",
    );
});
test("MetaContainer preserves duplicate names, empty/native/custom values and CDATA", async () => {
  const x = image(
    wrap("DataRole", ["Image", "AVE"]),
    wrap("DataRole", ["NORM"]),
    wrap("__proto__", ["inert"]),
    wrap("custom", ["", "<![CDATA[a < b]]>"]),
  );
  const m = await meta(x);
  assert.equal(m.rawXml, x);
  assert.equal(m.data.length, 4);
  assert.deepEqual(strings(m, "DataRole"), ["Image", "AVE", "NORM"]);
  assert.deepEqual(strings(m, "custom"), ["", "a < b"]);
  assert.deepEqual(attr(m, "DataRole"), ["Image", "AVE", "NORM"]);
  assert.equal(attr(m, "EchoTime"), undefined);
  assert.equal(m.data[2].name, "__proto__");
  assert.equal({}.inert, undefined);
});
test("MetaContainer required names/values/order/namespace and extension policy", async () => {
  for (const x of [
    "<wrong/>",
    '<ismrmrdMeta xmlns="urn:x"/>',
    image("<meta><value>x</value><name>a</name></meta>"),
    image("<meta><name>x</name></meta>"),
    image("<meta><name>x</name><name>y</name><value>v</value></meta>"),
    image("<meta>mixed<name>x</name><value>v</value></meta>"),
    image(wrap("a", ["<child/>"])),
  ])
    await rejects(meta(x), "schema");
  const x = image(wrap("custom", ["v"]) + '<v:extension xmlns:v="urn:v"/>');
  await rejects(meta(x), "schema");
  const m = await meta(x, { unknownElements: "preserve" });
  assert.equal(m.extensions.length, 1);
  assert.deepEqual(strings(m, "custom"), ["v"]);
});
test("explicit typed image attributes never rescale pixels, open LUT files or change orientation", async () => {
  const m = await meta(
    image(
      wrap("ImageRowDir", ["1", "-0", "0"]),
      wrap("ImageColumnDir", ["0", "1", "0"]),
      wrap("ImageSliceDir", ["0", "0", "1"]),
      wrap("RescaleSlope", ["2.5"]),
      wrap("RescaleIntercept", ["-1"]),
      wrap("WindowCenter", ["9007199254740993"]),
      wrap("WindowWidth", ["1"]),
      wrap("LUTFileName", ["/never-open.pal"]),
      wrap("EchoTime", ["2e1"]),
      wrap("InversionTime", ["INF"]),
      wrap("ROI_custom", ["1", "0", "0", "1", "0", "1", "2", "3"]),
    ),
  );
  assert.deepEqual(attr(m, "ImageRowDir"), [1, -0, 0]);
  assert.equal(attr(m, "WindowCenter"), 9007199254740993n);
  assert.equal(attr(m, "RescaleSlope"), 2.5);
  assert.equal(attr(m, "LUTFileName"), "/never-open.pal");
  assert.equal(attr(m, "EchoTime"), 20);
  assert.equal(attr(m, "InversionTime"), Infinity);
  assert.equal(attr(m, "ROI_custom").length, 8);
  assert.deepEqual(strings(m, "RescaleSlope"), ["2.5"]);
});
test("typed meta projections refuse ambiguous singleton duplicates, bad cardinality and invalid native numerics", async () => {
  for (const [name, values] of [
    ["ImageRowDir", ["1", "2"]],
    ["WindowWidth", ["1.5"]],
    ["WindowCenter", ["9223372036854775808"]],
    ["EchoTime", ["bad"]],
    ["ROI_bad", ["1", "2", "3", "4", "5", "6", "7"]],
    ["LUTFileName", ["a", "b"]],
  ]) {
    const m = await meta(image(wrap(name, values)));
    assert.throws(
      () => attr(m, name),
      (e) => e.code === "value",
    );
    assert.deepEqual(strings(m, name), values);
  }
  const m = await meta(image(wrap("EchoTime", ["1"]), wrap("EchoTime", ["2"])));
  assert.throws(
    () => attr(m, "EchoTime"),
    (e) => e.code === "value",
  );
});
test("established binary header/image records feed explicit XML parser without changing native bytes", async () => {
  const { vectors } = JSON.parse(
    await readFile(
      new URL("./fixtures/ismrmrd-vectors.json", import.meta.url),
      "utf8",
    ),
  );
  const v =
    vectors.find((v) => v.name === "image-le-1") ??
    vectors.find(
      (v) =>
        v.wire &&
        Buffer.from(v.wire, "base64").readUInt16LE(0) === 1022 &&
        v.little,
    );
  assert.ok(v);
  const wire = Buffer.from(v.wire, "base64"),
    message = decodeIsmrmrdMessage(wire, { byteOrder: "little" });
  assert.equal(message.kind, "image");
  const rawCopy = new Uint8Array(message.raw);
  const imageMeta = await meta(message.attributes);
  assert.equal(imageMeta.profile, "ismrmrd-meta");
  assert.deepEqual(message.raw, rawCopy);
  const payload = new TextEncoder().encode(minimum + "\0");
  const headerWire = new Uint8Array(6 + payload.length);
  const dv = new DataView(headerWire.buffer);
  dv.setUint16(0, 3, true);
  dv.setUint32(2, payload.length, true);
  headerWire.set(payload, 6);
  const headerMessage = decodeIsmrmrdMessage(headerWire);
  const h = await parse(headerMessage.textBytes, { stripFinalNuls: true });
  assert.equal(h.data.encoding[0].trajectory, "other");
  assert.deepEqual(headerMessage.textBytes, payload);
});
