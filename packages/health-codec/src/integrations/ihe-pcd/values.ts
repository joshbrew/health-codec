import type { Hl7Delimiters } from "../../clinical/hl7-v2.js";
import type { PcdValue } from "./types.js";
import {
  fail,
  single,
  split,
  decimal,
  field,
  entity,
  coded,
  composite,
} from "./fields.js";
const textKinds = new Set([
  "ST",
  "TX",
  "FT",
  "DT",
  "TM",
  "DTM",
  "TS",
  "ID",
  "IS",
]);
export function observationValue(
  s: string,
  type: string,
  d: Hl7Delimiters,
  maxSamples: number,
): PcdValue {
  single(s, d);
  const components = () => split(s, d.component, d.escape);
  if (type === "NM") return Object.freeze({ kind: "NM", decimal: decimal(s) });
  if (type === "NA") {
    const samples = split(s, d.component, d.escape, maxSamples);
    for (const n of samples) decimal(n);
    return Object.freeze({ kind: "NA", samples });
  }
  if (type === "NR") {
    const c = components();
    if (c.length > 2) fail("format");
    return Object.freeze({
      kind: "NR",
      low: field(c[0], decimal),
      high: field(c[1], decimal),
      components: c,
    });
  }
  if (type === "SN") {
    const c = components();
    return Object.freeze({
      kind: "SN",
      comparator: field(c[0]),
      number1: field(c[1], decimal),
      separator: field(c[2]),
      number2: field(c[3], decimal),
      components: c,
    });
  }
  if (type === "EI") return Object.freeze({ kind: "EI", entity: entity(s, d) });
  if (type === "CWE" || type === "CE" || type === "CNE")
    return Object.freeze({ kind: type, coded: coded(s, d) });
  if (type === "ED") {
    const c = components();
    return Object.freeze({
      kind: "ED",
      sourceApplication: field(c[0], (s) => composite(s, d, true)),
      typeOfData: field(c[1]),
      dataSubtype: field(c[2]),
      encoding: field(c[3]),
      data: field(c[4]),
      components: c,
    });
  }
  if (textKinds.has(type))
    return Object.freeze({ kind: type as "ST", text: s });
  return Object.freeze({ kind: "opaque", dataType: type, raw: s });
}
