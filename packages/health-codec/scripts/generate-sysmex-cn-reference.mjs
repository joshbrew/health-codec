import { readFile, writeFile } from "node:fs/promises";
const dir = new URL("../src/integrations/sysmex-cn/", import.meta.url),
  facts = JSON.parse(await readFile(new URL("references.json", dir), "utf8"));
let out =
  "// Generated from owned CN9.03 references.json. Advisory metadata only;native fields remain authoritative.\n";
for (const [name, list, key] of [
  ["cnEvaluations", facts.evaluations, "parameter"],
  ["cnAssays", facts.assays, "code"],
  ["cnMda", facts.mda, "parameter"],
]) {
  out += `export const ${name}=/* @__PURE__ */(()=>{const data=${JSON.stringify(Object.fromEntries(list.map((v) => [v[key], v])), null, 2)} as const;for(const value of Object.values(data)){Object.freeze(value.pages);Object.freeze(value);}return Object.freeze(data);})();\n`;
}
out += `export const cnImageParameters=/* @__PURE__ */(()=>Object.freeze(${JSON.stringify(facts.imageParameters)} as const))();\nexport const cnMixingReferences=/* @__PURE__ */(()=>Object.freeze(${JSON.stringify(facts.mixingReferences)} as const))();\n`;
await writeFile(new URL("reference.ts", dir), out);
