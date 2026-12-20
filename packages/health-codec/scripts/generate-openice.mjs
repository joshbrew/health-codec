/** Offline pinned IDL subset parser. Fails unknown grammar; never executes source or invokes a vendor generator. */
import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const root = new URL("../src/integrations/openice/", import.meta.url),
  bytes = fs.readFileSync(new URL("schema/ice.idl", root));
assert.equal(
  createHash("sha256").update(bytes).digest("hex"),
  "aaf649b02e233da13ea8850b96d8d4a34009b2678e8fc1a1ff8ad251a4039f5e",
);
const raw = bytes.toString("utf8"),
  text = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
const defs = {};
function shape(t) {
  t = t.trim();
  let m;
  if ((m = /^(w?string)\s*<\s*(\d+)\s*>$/.exec(t)))
    return { kind: m[1], max: Number(m[2]) };
  if ((m = /^sequence\s*<\s*(\w+)\s*,\s*(\d+)\s*>$/.exec(t)))
    return { kind: "sequence", item: shape(m[1]), max: Number(m[2]) };
  if (["long", "float", "octet", "boolean"].includes(t)) return { kind: t };
  if (/^\w+$/.test(t)) return { kind: "ref", name: t };
  throw Error("Unsupported IDL type " + t);
}
for (const m of text.matchAll(/typedef\s+([^;]+?)\s+(\w+)\s*;/g))
  defs[m[2]] = { kind: "alias", value: shape(m[1]) };
for (const m of text.matchAll(/enum\s+(\w+)\s*\{([^}]+)\}\s*;/g))
  defs[m[1]] = {
    kind: "enum",
    values: m[2]
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  };
for (const m of text.matchAll(
  /(?:(@(mutable|final|nested))\s+)?struct\s+(\w+)\s*\{([^}]+)\}\s*;/g,
)) {
  const fields = m[4]
    .split(";")
    .map((x) => x.trim())
    .filter(Boolean)
    .map((field) => {
      const f = /^(@key\s+)?([\s\S]+?)\s+(\w+)$/.exec(field);
      if (!f) throw Error("Unsupported field " + field);
      return { name: f[3], key: !!f[1], type: shape(f[2]) };
    });
  defs[m[3]] = { kind: "struct", extensibility: m[2] ?? "default", fields };
}
function verify(s) {
  if (s.kind === "ref") assert.ok(defs[s.name], s.name);
  if (s.kind === "sequence") verify(s.item);
}
for (const d of Object.values(defs)) {
  if (d.kind === "alias") verify(d.value);
  if (d.fields) d.fields.forEach((f) => verify(f.type));
}
const topics = {
  HeartBeat: "HeartBeat",
  TimeSync: "TimeSync",
  DeviceIdentity: "DeviceIdentity",
  DeviceConnectivity: "DeviceConnectivity",
  MDSConnectivity: "MDSConnectivity",
  Numeric: "Numeric",
  SampleArray: "SampleArray",
  InfusionStatus: "InfusionStatus",
  AlarmLimit: "AlarmLimit",
  DeviceAlertCondition: "DeviceAlertCondition",
  PatientAlert: "Alert",
  TechnicalAlert: "Alert",
  Patient: "Patient",
};
for (const topic of Object.keys(topics))
  assert.ok(text.includes(`const string ${topic}Topic = "${topic}"`));
const prefix = (n) => "OpenIce" + (n === "Time_t" ? "Time" : n);
function ts(s) {
  if (s.kind === "ref") return prefix(s.name);
  if (s.kind === "sequence")
    return s.item.kind === "float"
      ? "Float32Array"
      : s.item.kind === "octet"
        ? "Uint8Array"
        : "readonly (" + ts(s.item) + ")[]";
  return s.kind === "string" || s.kind === "wstring"
    ? "string"
    : s.kind === "boolean"
      ? "boolean"
      : "number";
}
const docs = {
  Time_t:
    "Native signed int32 sec/nanosec fields. No normalization or clock synchronization; openIceTimeNs explicitly validates canonical nanoseconds.",
  Numeric:
    "Sensor observation,usually <=3 Hz. Includes all five native key fields,device time and presentation time. value is float32,including exceptional values.",
  SampleArray:
    "Waveform block,usually >3 Hz. Native frequency is signed int32,not guaranteed positive. OpenICE specifies device/source timestamps at the END of the array. No automatic start-time conversion.",
  InfusionStatus:
    "Deprecated speculative OpenICE status structure. Preserved as published;not a programming/control interface.",
  Patient:
    "Explicitly selected native MRN/name topic. No relationship to a device UDI is inferred.",
  DeviceIdentity:
    "Native device identity and opaque MIME/image icon bytes. Content is never rendered or executed.",
};
const fields = {
  unique_device_identifier:
    "Native device UDI;not an authenticated identity or inferred patient association.",
  metric_id:
    "Native ISO/IEEE11073/Rosetta nomenclature string. No unit or physiological conversion is implied.",
  vendor_metric_id:
    "Native vendor nomenclature;may be empty. Retained even when not part of older pragma key lists.",
  unit_id:
    "Native unit nomenclature string. Kept alongside the measurement,without automatic SI conversion.",
  instance_id:
    "Signed int32 sensor disambiguator;negative values and nonzero numbering are not normalized.",
  device_time:
    "Device-provided clock,distinct from presentation_time and DDS SampleInfo timestamps. SampleArray timestamps mark the block END.",
  presentation_time:
    "Native OpenICE presentation clock;no synchronization or UTC validity is established.",
  frequency:
    "Signed native sample frequency;do not derive spacing when zero/negative. This is also a SampleArray DDS key.",
  values:
    "Owned float32 waveform sequence,maximum1024 values. Native order and exceptional float values retained;not serialized CDR bytes.",
  sec: "Signed int32 native seconds;epoch/clock validity is source-owned.",
  nanosec:
    "Signed int32 native nanosecond component. Retained even if noncanonical;explicit time conversion validates0..999999999.",
  icon: "Opaque MIME-described native icon. Never rendered,decoded or fetched automatically.",
  valid_targets:
    "Up to128 native UTF-32 target strings. Informational;not connection/control authorization.",
  partition:
    "Published native partition text;does not change this connection or grant access.",
};
let model =
  "/** Generated from mdpnp/mdpnp@ea30b5d9ea91292353c36e87852dff84c32a3e23 ice.idl. BSD-2-Clause,MD PnP Program. See schema/LICENSE. */\n";
for (const [name, d] of Object.entries(defs)) {
  model +=
    "/** " +
    (docs[name] ??
      `Native ice::${name};source field order,bounds and key annotations are retained in the bundled schema.`) +
    " */\n";
  if (d.kind === "alias")
    model += `export type ${prefix(name)} = ${ts(d.value)};\n`;
  if (d.kind === "enum")
    model += `export const openIce${name} = ${JSON.stringify(Object.fromEntries(d.values.map((v, i) => [v, i])))} as const;\nexport type ${prefix(name)} = (typeof openIce${name})[keyof typeof openIce${name}];\n`;
  if (d.kind === "struct")
    model +=
      `export interface ${prefix(name)} {\n` +
      d.fields
        .map(
          (f) =>
            `/** ${f.key ? "DDS instance key. " : ""}${fields[f.name] ?? (f.type.kind === "ref" ? "Native ice::" + f.type.name : f.type.kind) + (f.type.max ? " maximum " + f.type.max : "") + "."} */\nreadonly ${f.name}: ${ts(f.type)};`,
        )
        .join("\n") +
      "\n}\n";
}
model +=
  "export interface OpenIceTopicTypes {\n" +
  Object.entries(topics)
    .map(([k, v]) => `readonly ${k}: ${prefix(v)};`)
    .join("\n") +
  "\n}\nexport type OpenIceTopic = keyof OpenIceTopicTypes;\n";
model +=
  "/** Exact disposed-instance key fields;measurement values are never available as disposed keys. */\nexport interface OpenIceTopicKeys {\n" +
  Object.entries(topics)
    .map(
      ([topic, name]) =>
        `readonly ${topic}: Pick<${prefix(name)}, ${
          defs[name].fields
            .filter((f) => f.key)
            .map((f) => JSON.stringify(f.name))
            .join(" | ") || "never"
        }>;`,
    )
    .join("\n") +
  "\n}\n";
const schema = {
  sourceCommit: "ea30b5d9ea91292353c36e87852dff84c32a3e23",
  sourceSha256: createHash("sha256").update(bytes).digest("hex"),
  definitions: defs,
  topics,
};
for (const [name, value] of [
  ["model.ts", model],
  ["schema/types.json", JSON.stringify(schema, null, 2) + "\n"],
]) {
  const target = new URL(name, root);
  if (process.argv.includes("--check"))
    assert.equal(fs.readFileSync(target, "utf8"), value);
  else fs.writeFileSync(target, value);
}
console.log(
  JSON.stringify({
    definitions: Object.keys(defs).length,
    readTopics: Object.keys(topics).length,
    check: process.argv.includes("--check"),
  }),
);
