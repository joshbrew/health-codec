import { readFile, writeFile } from "node:fs/promises";
const folder = new URL("../src/integrations/sysmex-cs2500/", import.meta.url),
  schema = JSON.parse(await readFile(new URL("fields.json", folder), "utf8"));
const ous = JSON.parse(
  await readFile(new URL("profiles/ous302.json", folder), "utf8"),
);
const name = (k) =>
  "SysmexCs2500" +
  k
    .split("-")
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join("") +
  "Fields";
let out =
  "// Generated from the owned factual fields.json inventory. Regenerate with scripts/generate-sysmex-cs2500-types.mjs.\nimport type {AstmField,AstmRecord,AstmMessage} from '../astm/types.js';\nimport type {SysmexCs2500Profile,SysmexCs2500DefaultProfile} from './profiles.js';\n";
for (const [kind, { fields }] of Object.entries(schema.records))
  out +=
    `export interface ${name(kind)} {\n` +
    fields
      .map(
        ({ name, position, doc }) =>
          `  /** ${kind} field${position}. ${doc} */\n  readonly ${name}:AstmField;\n`,
      )
      .join("") +
    "}\n";
out +=
  `export interface SysmexCs2500OusResultFields extends Omit<SysmexCs2500ResultFields,${Object.keys(
    ous.resultFieldDocs,
  )
    .map((k) => JSON.stringify(k))
    .join("|")}> {\n` +
  Object.entries(ous.resultFieldDocs)
    .map(([k, doc]) => `/** ${doc} */ readonly ${k}:AstmField;\n`)
    .join("") +
  "}\n";
out +=
  "export interface SysmexCs2500NativeFieldMap<Q extends SysmexCs2500Profile=SysmexCs2500DefaultProfile> {\n" +
  Object.keys(schema.records)
    .map(
      (k) =>
        `  readonly '${k}':${k === "result" ? "Q extends 'sysmex-cs2500-ous-3.02-e1394-97'?SysmexCs2500OusResultFields:SysmexCs2500ResultFields" : name(k)};\n`,
    )
    .join("") +
  "}\n";
out += `export type SysmexCs2500RecordKind=keyof SysmexCs2500NativeFieldMap;\nexport type SysmexCs2500Record<Q extends SysmexCs2500Profile=SysmexCs2500DefaultProfile>={readonly [K in SysmexCs2500RecordKind]:{readonly kind:K;readonly native:SysmexCs2500NativeFieldMap<Q>[K];readonly record:AstmRecord;/** Index of the structural parent record in this message,not patient identity. */readonly parentRecordIndex:number|null}}[SysmexCs2500RecordKind];\n`;
out += `export interface SysmexCs2500Message<Q extends SysmexCs2500Profile=SysmexCs2500DefaultProfile> {readonly profile:Q;readonly records:readonly SysmexCs2500Record<Q>[];readonly original:AstmMessage;}\n`;
await writeFile(new URL("models.ts", folder), out);
const mapping = Object.fromEntries(
  Object.entries(schema.records).map(([kind, { fields }]) => [
    kind,
    Object.fromEntries(fields.map((f) => [f.name, f.position])),
  ]),
);
await writeFile(
  new URL("field-map.ts", folder),
  "// Generated from fields.json;no runtime JSON load.\nexport const sysmexCs2500Fields=" +
    JSON.stringify(mapping, null, 2) +
    " as const;\n",
);
console.log(
  JSON.stringify({
    recordKinds: Object.keys(mapping).length,
    fieldMappings: Object.values(mapping).reduce(
      (n, v) => n + Object.keys(v).length,
      0,
    ),
  }),
);
const reference =
  "// Generated from profiles/ous302.json;functional facts only.\n" +
  [
    ["cs2500OusEvaluations", ous.evaluationParameters],
    ["cs2500OusPlateletAssays", ous.plateletAssays],
  ]
    .map(
      ([name, values]) =>
        "export const " +
        name +
        "= /* @__PURE__ */ (()=>{const values=" +
        JSON.stringify(
          Object.fromEntries(
            values.map((v) => [
              v.parameter,
              Object.fromEntries(
                Object.entries(v).filter(
                  ([k]) => !["pages", "parameter"].includes(k),
                ),
              ),
            ]),
          ),
          null,
          2,
        ) +
        " as const;for(const v of Object.values(values))Object.freeze(v);return Object.freeze(values);})();\n",
    )
    .join("");
await writeFile(new URL("ous-reference.ts", folder), reference);
