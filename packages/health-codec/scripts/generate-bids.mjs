/** Offline generation from the bundled, pinned BIDS schema subset. No YAML/vendor runtime. */
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const base = new URL("../src/integrations/bids/", import.meta.url);
const schema = JSON.parse(fs.readFileSync(new URL("schema.json", base)));
const quote = JSON.stringify;
function doc(s) {
  return (
    "/** " +
    (s.description ?? s.display_name ?? "BIDS metadata value.")
      .replaceAll("*/", "* /")
      .trim()
      .replaceAll("\n", "\n * ") +
    (s.unit ? "\n * Unit: " + s.unit : "") +
    " */"
  );
}
function type(s) {
  if (s.anyOf) return [...new Set(s.anyOf.map(type))].join(" | ");
  if (s.enum) return s.enum.map((x) => quote(x)).join(" | ");
  if (s.type === "string") return "string";
  if (s.type === "number" || s.type === "integer") return "number";
  if (s.type === "boolean") return "boolean";
  if (s.type === "array") return "readonly (" + type(s.items) + ")[]";
  if (s.type === "object") {
    if (!s.properties)
      return (
        "Readonly<Record<string, " +
        (typeof s.additionalProperties === "object"
          ? type(s.additionalProperties)
          : "BidsJsonValue") +
        ">>"
      );
    const props = Object.entries(s.properties)
      .map(
        ([k, v]) =>
          doc(v) +
          "\nreadonly " +
          quote(k) +
          (s.required?.includes(k) ? "" : "?") +
          ": " +
          type(v) +
          ";",
      )
      .join("\n");
    return (
      "{\n" + props + "\nreadonly [key: string]: BidsJsonValue | undefined;\n}"
    );
  }
  throw Error("Unsupported BIDS schema node");
}
const byName = new Map();
for (const s of Object.values(schema.metadata)) {
  const list = byName.get(s.name) ?? [];
  list.push(s);
  byName.set(s.name, list);
}
let out =
  "/** Generated from BIDS " +
  schema.bidsVersion +
  "; CC BY 4.0 BIDS Contributors. See docs/files/BIDS.md and LICENSE. Do not edit. */\n";
out +=
  "/** Optional object keys may be absent; the parser never produces an explicit undefined JSON value. */\nexport type BidsJsonValue = null | boolean | number | string | readonly BidsJsonValue[] | { readonly [key: string]: BidsJsonValue | undefined };\n";
out +=
  "/** Known fields are shape-checked. Modality requirements, formats and cross-field rules require a full BIDS validator. */\nexport interface BidsMetadata {\n";
for (const [name, list] of byName) {
  out +=
    list.map(doc).join("\n") +
    "\nreadonly " +
    quote(name) +
    "?: " +
    [...new Set(list.map(type))].join(" | ") +
    ";\n";
}
out += "readonly [key: string]: BidsJsonValue | undefined;\n}\n";
out += "export interface BidsDatasetDescription {\n";
for (const name of schema.datasetFields) {
  const s = schema.metadata[name];
  out +=
    doc(s) +
    "\nreadonly " +
    quote(name) +
    (["Name", "BIDSVersion"].includes(name) ? "" : "?") +
    ": " +
    type(s) +
    ";\n";
}
out += "readonly [key: string]: BidsJsonValue | undefined;\n}\n";
out +=
  "/** Original lexical labels/indices: leading zeroes and plus signs are not normalized. */\nexport interface BidsEntities {\n";
for (const s of Object.values(schema.entities))
  out += doc(s) + "\nreadonly " + quote(s.name) + "?: string;\n";
out += "readonly [key: string]: string | undefined;\n}\n";
const target = new URL("model.ts", base);
if (process.argv.includes("--check")) {
  if (fs.readFileSync(target, "utf8") !== out) throw Error("Stale BIDS model");
} else fs.writeFileSync(target, out);
function shape(s) {
  const result = {};
  for (const key of [
    "type",
    "enum",
    "minimum",
    "maximum",
    "exclusiveMinimum",
    "minItems",
    "maxItems",
    "required",
  ])
    if (s[key] !== undefined) result[key] = s[key];
  if (s.items) result.items = shape(s.items);
  if (s.anyOf) result.anyOf = s.anyOf.map(shape);
  if (s.properties)
    result.properties = Object.fromEntries(
      Object.entries(s.properties).map(([k, v]) => [k, shape(v)]),
    );
  if (s.additionalProperties !== undefined)
    result.additionalProperties =
      typeof s.additionalProperties === "object"
        ? shape(s.additionalProperties)
        : s.additionalProperties;
  return result;
}
const runtime =
  "/** Generated validation-only projection; descriptions stay in model.ts and source schema.json. CC BY 4.0 BIDS Contributors. */\n" +
  "export const bidsMetadataShapes = " +
  quote(Object.fromEntries([...byName].map(([k, v]) => [k, v.map(shape)]))) +
  ";\n" +
  "export const bidsEntityNames = " +
  quote(schema.entityOrder.map((k) => schema.entities[k].name)) +
  ";\n" +
  "export const bidsIndexNames = " +
  quote(
    Object.values(schema.entities)
      .filter((v) => v.format === "index")
      .map((v) => v.name),
  ) +
  ";\n" +
  "export const bidsFileExtensions = " +
  quote(
    schema.extensions
      .filter((x) => x !== ".*")
      .sort((a, b) => b.length - a.length),
  ) +
  ";\n";
const runtimeTarget = new URL("runtime.ts", base);
if (process.argv.includes("--check")) {
  if (fs.readFileSync(runtimeTarget, "utf8") !== runtime)
    throw Error("Stale BIDS runtime");
} else fs.writeFileSync(runtimeTarget, runtime);
console.log(
  JSON.stringify({
    bids: schema.bidsVersion,
    definitions: Object.keys(schema.metadata).length,
    fields: byName.size,
    entities: Object.keys(schema.entities).length,
    checked: process.argv.includes("--check"),
  }),
);
