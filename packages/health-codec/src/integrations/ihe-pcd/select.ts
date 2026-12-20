import type {
  PcdSelections,
  PcdSelected,
  PcdReport,
  PcdValueType,
  PcdSelector,
  PcdObservation,
  PcdValue,
} from "./types.js";
import { fail, populated, codeIs } from "./fields.js";
const known = new Set([
  "NM",
  "NA",
  "NR",
  "SN",
  "EI",
  "ED",
  "CE",
  "CWE",
  "CNE",
  "ST",
  "TX",
  "FT",
  "DT",
  "TM",
  "DTM",
  "TS",
  "ID",
  "IS",
  "opaque",
]);
/** Explicit code/system/type mappings;results retain patient/order/path/source indices and every native status unless a status filter is supplied. */
export function selectPcdMetrics<const S extends PcdSelections>(
  report: PcdReport,
  selections: S,
): PcdSelected<S> {
  if (
    !report ||
    !Array.isArray(report.observations) ||
    !selections ||
    typeof selections !== "object" ||
    Array.isArray(selections) ||
    Object.keys(selections).length > 128
  )
    fail("input");
  const out: Record<string, readonly PcdObservation[]> = Object.create(null);
  for (const [key, s] of Object.entries(selections)) {
    if (
      !s ||
      !known.has(s.type) ||
      !s.code ||
      typeof s.code.identifier !== "string" ||
      typeof s.code.codingSystem !== "string" ||
      (s.units && (!s.units.identifier || !s.units.codingSystem)) ||
      (s.pathPrefix &&
        (!Array.isArray(s.pathPrefix) ||
          s.pathPrefix.length > 6 ||
          s.pathPrefix.some(
            (p) => typeof p !== "string" || p.length > 32 || !/^\d+$/.test(p),
          ))) ||
      (s.statuses &&
        (!Array.isArray(s.statuses) ||
          s.statuses.length > 32 ||
          s.statuses.some((v) => typeof v !== "string"))) ||
      (s.patientResultIndex !== undefined &&
        (!Number.isInteger(s.patientResultIndex) ||
          s.patientResultIndex < 0)) ||
      (s.orderIndex !== undefined &&
        (!Number.isInteger(s.orderIndex) || s.orderIndex < 0))
    )
      fail("input");
    const prefix = s.pathPrefix?.map((p) => p.replace(/^0+(?=\d)/, ""));
    out[key] = Object.freeze(
      report.observations.filter((o) => {
        const value = populated(o.value);
        return (
          value?.kind === s.type &&
          codeIs(
            populated(o.identifier),
            s.code.identifier,
            s.code.codingSystem,
          ) &&
          (!s.units ||
            codeIs(
              populated(o.units),
              s.units.identifier,
              s.units.codingSystem,
            )) &&
          (s.patientResultIndex === undefined ||
            o.patientResultIndex === s.patientResultIndex) &&
          (s.orderIndex === undefined || o.orderIndex === s.orderIndex) &&
          (!prefix || prefix.every((p, i) => o.path.parts[i] === p)) &&
          (!s.statuses || s.statuses.includes(populated(o.resultStatus) ?? ""))
        );
      }),
    );
  }
  return Object.freeze(out) as PcdSelected<S>;
}
