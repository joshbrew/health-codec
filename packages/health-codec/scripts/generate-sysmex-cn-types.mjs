import { readFile, writeFile } from "node:fs/promises";
const dir = new URL("../src/integrations/sysmex-cn/", import.meta.url);
const schema = JSON.parse(await readFile(new URL("fields.json", dir), "utf8"));
const name = (k) =>
  "SysmexCn" +
  k
    .split("-")
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join("") +
  "Fields";
let out =
  '// Generated from owned CN9.03 fields.json;run scripts/generate-sysmex-cn-types.mjs.\nimport type {AstmField,AstmRecord,AstmMessage} from "../astm/types.js";\n';
out +=
  '/** Host-selected model label;not an authenticated physical identity. */\nexport type SysmexCnModel="CN-3000"|"CN-6000"|"CN-3500"|"CN-6500";\n';
for (const [kind, r] of Object.entries(schema.records))
  out +=
    `export interface ${name(kind)} {\n` +
    r.fields
      .map(
        (f) =>
          `/** CN9.03 ${kind} field${f.position}. ${f.doc} */ readonly ${f.name}:AstmField;\n`,
      )
      .join("") +
    "}\n";
out +=
  "export interface SysmexCnNativeFieldMap {\n" +
  Object.keys(schema.records)
    .map((k) => `readonly ${JSON.stringify(k)}:${name(k)};\n`)
    .join("") +
  "}\n";
out +=
  "export type SysmexCnRecordKind=keyof SysmexCnNativeFieldMap;\nexport type SysmexCnRecord={readonly [K in SysmexCnRecordKind]:{readonly kind:K;readonly native:SysmexCnNativeFieldMap[K];readonly record:AstmRecord;/** Structural parent index in this message,never an account or global patient ID. */readonly parentRecordIndex:number|null}}[SysmexCnRecordKind];\n";
out +=
  'export interface SysmexCnMessage<M extends SysmexCnModel=SysmexCnModel>{readonly profile:"sysmex-cn-9.03-e1394-97";readonly model:M;readonly records:readonly SysmexCnRecord[];readonly original:AstmMessage}\n';
await writeFile(new URL("models.ts", dir), out);
await writeFile(
  new URL("field-map.ts", dir),
  "// Generated from owned CN9.03 fields.json.\nexport const sysmexCnFields=" +
    JSON.stringify(
      Object.fromEntries(
        Object.entries(schema.records).map(([k, r]) => [
          k,
          Object.fromEntries(r.fields.map((f) => [f.name, f.position])),
        ]),
      ),
      null,
      2,
    ) +
    " as const;\n",
);
