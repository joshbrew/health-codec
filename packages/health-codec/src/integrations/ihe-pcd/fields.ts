import {
  PcdError,
  type PcdField,
  type PcdComposite,
  type PcdCoded,
  type PcdEntityIdentifier,
  type PcdPatientIdentifier,
  type PcdPath,
} from "./types.js";
import type { Hl7Delimiters } from "../../clinical/hl7-v2.js";
export const fail = (
  code: ConstructorParameters<typeof PcdError>[0],
): never => {
  throw new PcdError(code);
};
export function limit(n: number | undefined, d: number, max: number, min = 1) {
  n ??= d;
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : fail("input");
}
export function field<T = string>(
  raw: string | undefined,
  decode: (s: string) => T = (s: string) => s as T,
): PcdField<T> {
  return Object.freeze(
    raw === undefined
      ? { presence: "absent", raw: undefined }
      : raw === ""
        ? { presence: "empty", raw }
        : raw === '""'
          ? { presence: "null", raw }
          : { presence: "value", raw, value: decode(raw) },
  );
}
export const populated = <T>(f: PcdField<T>): T | undefined =>
  f.presence === "value" ? f.value : undefined;
/** Split only literal delimiters outside escapes;no decoding,format execution or normalization. */
export function split(
  s: string,
  delimiter: string,
  escape: string,
  max = 1024,
): readonly string[] {
  const out: string[] = [];
  let at = 0,
    escaped = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === escape) escaped = !escaped;
    else if (s[i] === delimiter && !escaped) {
      if (out.length + 1 >= max) fail("capacity");
      out.push(s.slice(at, i));
      at = i + 1;
    }
  }
  if (escaped) fail("format");
  out.push(s.slice(at));
  return Object.freeze(out);
}
export function composite(
  s: string,
  d: Hl7Delimiters,
  sub = false,
): PcdComposite {
  return Object.freeze({
    raw: s,
    components: split(s, sub ? d.subcomponent : d.component, d.escape),
  });
}
export function single(s: string, d: Hl7Delimiters) {
  if (split(s, d.repetition, d.escape).length !== 1) fail("unsupported");
  return s;
}
export function coded(s: string, d: Hl7Delimiters): PcdCoded {
  const c = composite(single(s, d), d),
    f = (i: number) => field(c.components[i]);
  return Object.freeze({
    ...c,
    identifier: f(0),
    text: f(1),
    codingSystem: f(2),
    alternateIdentifier: f(3),
    alternateText: f(4),
    alternateCodingSystem: f(5),
    codingSystemVersion: f(6),
    alternateCodingSystemVersion: f(7),
    originalText: f(8),
  });
}
export function entity(s: string, d: Hl7Delimiters): PcdEntityIdentifier {
  const c = composite(single(s, d), d),
    f = (i: number) => field(c.components[i]);
  return Object.freeze({
    ...c,
    entityIdentifier: f(0),
    namespaceId: f(1),
    universalId: f(2),
    universalIdType: f(3),
  });
}
export function patientIdentifier(
  s: string,
  d: Hl7Delimiters,
): PcdPatientIdentifier {
  const c = composite(s, d),
    f = (i: number) => field(c.components[i]),
    h = (i: number) => field(c.components[i], (s) => composite(s, d, true));
  return Object.freeze({
    ...c,
    id: f(0),
    checkDigit: f(1),
    checkDigitScheme: f(2),
    assigningAuthority: h(3),
    identifierType: f(4),
    assigningFacility: h(5),
    effectiveDate: f(6),
    expirationDate: f(7),
    assigningJurisdiction: h(8),
    assigningAgency: h(9),
  });
}
export const decimal = (s: string) => {
  if (s.length > 256 || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))
    fail("format");
  return s;
};
export const integer = (s: string) => {
  if (s.length > 256 || !/^[+-]?\d+$/.test(s)) fail("format");
  return s;
};
const canonical = (s: string) => {
  if (s.length > 32 || !/^\d+$/.test(s)) return fail("format");
  return s.replace(/^0+(?=\d)/, "");
};
export function pcdPath(raw: string): PcdPath {
  if (typeof raw !== "string" || raw.length > 256) fail("input");
  const parts = raw.split(".").map(canonical);
  if (parts.length < 4 || parts.length > 6) fail("unsupported");
  const core = parts.slice(0, 4),
    [m, v, c, i] = core;
  const ancestors: string[] = [];
  if (parts.length === 6) ancestors.push(parts.slice(0, 5).join("."));
  if (parts.length > 4) ancestors.push(core.join("."));
  if (i !== "0") ancestors.push([m, v, c, "0"].join("."));
  if (c !== "0") ancestors.push([m, v, "0", "0"].join("."));
  if (v !== "0") ancestors.push([m, "0", "0", "0"].join("."));
  const level =
    parts.length === 6
      ? "subfacet"
      : parts.length === 5
        ? "facet"
        : i !== "0"
          ? "metric"
          : c !== "0"
            ? "channel"
            : v !== "0"
              ? "vmd"
              : "mds";
  return Object.freeze({
    raw,
    key: parts.join("."),
    parts: Object.freeze(parts),
    level,
    ancestorKeys: Object.freeze(
      [...new Set(ancestors)].filter((k) => k !== parts.join(".")),
    ),
  });
}
export function codeIs(
  c: PcdCoded | undefined,
  identifier: string,
  codingSystem: string,
): boolean {
  return (
    !!c &&
    ((populated(c.identifier) === identifier &&
      populated(c.codingSystem) === codingSystem) ||
      (populated(c.alternateIdentifier) === identifier &&
        populated(c.alternateCodingSystem) === codingSystem))
  );
}
