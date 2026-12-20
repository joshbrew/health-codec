/** Extract published wire facts only. Supply the pinned api.proto locally;no network or compiler package is required. */
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
if (!process.argv[2])
  throw Error(
    "Usage: node scripts/generate-esphome-native-schema.mjs <api.proto> [--check]",
  );
const raw = await readFile(process.argv[2], "utf8").then((s) =>
    s.replaceAll("\r\n", "\n"),
  ),
  source = raw.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, ""),
  hash = createHash("sha256").update(raw).digest("hex"),
  enums = {},
  schemas = {};
assert.equal(
  hash,
  "9446ada70c0d88fc43355931666d9eeb19d447759158c22e85f6f5ba28b416d5",
  "Expected pinned ESPHome2026.10.1 api.proto",
);
for (const [, name, body] of source.matchAll(
  /\benum\s+(\w+)\s*\{([^{}]*)\}/g,
)) {
  const re = /^\s*(\w+)\s*=\s*(-?\d+)(?:\s*\[[^;]*?\])?\s*;/gm;
  enums[name] = Object.fromEntries(
    [...body.matchAll(re)].map((m) => [m[1], Number(m[2])]),
  );
  assert.ok(Object.keys(enums[name]).length);
  assert.equal(
    body
      .replace(re, "")
      .replace(/\boption\b\s*[^;]*;/g, "")
      .trim(),
    "",
    "Unparsed enum " + name,
  );
}
let count = 0;
for (const [, name, body] of source.matchAll(
  /\bmessage\s+(\w+)\s*\{([^{}]*)\}/g,
)) {
  const id = body.match(/option\s*\(id\)\s*=\s*(\d+)\s*;/)?.[1],
    direction =
      body
        .match(/option\s*\(source\)\s*=\s*SOURCE_(\w+)\s*;/)?.[1]
        ?.toLowerCase() ?? "nested",
    fields = {};
  const rest = body
    .replace(/\boption\b\s*[\s\S]*?;/g, "")
    .replace(/reserved\s+[^;]*;/g, "");
  for (const m of rest.matchAll(
    /^\s*(repeated\s+)?(\w+)\s+(\w+)\s*=\s*(\d+)(?:\s*\[([^;]*?)\])?\s*;/gm,
  )) {
    const spec = {
      id: Number(m[4]),
      type: m[2],
      repeated: !!m[1],
      deprecated: /\bdeprecated\s*=\s*true/.test(m[5] ?? ""),
    };
    const max = m[5]?.match(/\(max_data_length\)\s*=\s*(\d+)/)?.[1],
      ifdef = m[5]?.match(/\(field_ifdef\)\s*=\s*"([^"]+)"/)?.[1];
    if (max !== undefined) spec.maxLength = Number(max);
    if (ifdef) spec.feature = ifdef;
    assert.ok(!Object.values(fields).some((f) => f.id === spec.id));
    fields[m[3]] = spec;
    count++;
  }
  assert.equal(
    rest
      .replace(
        /^\s*(repeated\s+)?\w+\s+\w+\s*=\s*\d+(?:\s*\[[^;]*?\])?\s*;/gm,
        "",
      )
      .trim(),
    "",
    "Unparsed syntax in " + name,
  );
  schemas[name] = {
    ...(id ? { id: Number(id) } : {}),
    direction,
    deprecated: /option\s*deprecated\s*=\s*true/.test(body),
    fields,
  };
}
const primitives = {
  string: "string",
  bytes: "Uint8Array",
  bool: "boolean",
  uint32: "number",
  int32: "number",
  sint32: "number",
  fixed32: "number",
  float: "number",
  uint64: "bigint",
};
assert.equal(Object.keys(schemas).length, 184);
assert.equal(Object.keys(enums).length, 50);
assert.equal(count, 882);
const ids = Object.values(schemas)
  .filter((s) => s.id !== undefined)
  .map((s) => s.id);
assert.equal(ids.length, 160);
assert.equal(new Set(ids).size, ids.length);
for (const s of Object.values(schemas))
  for (const f of Object.values(s.fields))
    assert.ok(
      primitives[f.type] || enums[f.type] || schemas[f.type],
      "Unresolved " + f.type,
    );
const intro =
  "// Generated from pinned ESPHome2026.10.1 api.proto wire facts. Do not edit;use scripts/generate-esphome-native-schema.mjs.\n";
const tree =
  intro +
  `export const esphomeNativeSchemaSourceHash=${JSON.stringify(hash)};\nexport const esphomeNativeEnums=${JSON.stringify(enums, null, 2)} as const;\nexport const esphomeNativeSchemas=${JSON.stringify(schemas, null, 2)} as const;\nfor(const e of Object.values(esphomeNativeEnums))Object.freeze(e);Object.freeze(esphomeNativeEnums);for(const s of Object.values(esphomeNativeSchemas)){for(const f of Object.values(s.fields))Object.freeze(f);Object.freeze(s.fields);Object.freeze(s);}Object.freeze(esphomeNativeSchemas);\n`;
let types = intro;
for (const [name, s] of Object.entries(schemas)) {
  types += `/** Native ${name};${s.id === undefined ? "nested structure" : "message ID" + s.id + ",direction " + s.direction}. Fields are wire-present only;proto3 omitted defaults are not materialized.${s.deprecated ? " Declared deprecated by the upstream schema;not a supported login workflow." : ""} */\nexport interface ${name}{\n`;
  for (const [k, f] of Object.entries(s.fields)) {
    const t = primitives[f.type] ?? (enums[f.type] ? "number" : f.type);
    types += `/** Wire field${f.id},${f.type}${f.repeated ? ",repeated (packed or unpacked input accepted)" : ""}.${f.maxLength !== undefined ? " Firmware-declared maximum " + f.maxLength + " bytes;not a transport framing limit." : ""}${f.feature ? " Emitted when " + f.feature + " is compiled." : ""}${f.deprecated ? " Upstream deprecated field." : ""}${enums[f.type] ? " Known values:esphomeNativeEnums." + f.type + ";unknown numeric values remain valid." : ""} */readonly ${k}?:${f.repeated ? "readonly " + t + "[]" : t};\n`;
  }
  types += "}\n";
}
types +=
  "export interface EsphomeNativeMessages{\n" +
  Object.keys(schemas)
    .map((n) => `readonly ${n}:${n};`)
    .join("\n") +
  "\n}\nexport type EsphomeNativeMessageName=keyof EsphomeNativeMessages;\nexport type EsphomeNativeMessage<N extends EsphomeNativeMessageName>=EsphomeNativeMessages[N];\n";
for (const [name, value] of [
  ["native-schema.ts", tree],
  ["native-messages.ts", types],
]) {
  const path = new URL("../src/integrations/esphome/" + name, import.meta.url);
  if (process.argv.includes("--check"))
    assert.equal(await readFile(path, "utf8"), value, name + " stale");
  else await writeFile(path, value);
}
console.log(
  JSON.stringify({
    messages: 184,
    messageIds: 160,
    enums: 50,
    fields: 882,
    sha256: hash,
    checked: process.argv.includes("--check"),
  }),
);
