import schema from "./schema/types.json" with { type: "json" };
import { OpenIceError } from "./types.js";
import type { OpenIceReaders, OpenIceSelection } from "./types.js";
import type { OpenIceTopic } from "./model.js";
export const openIceTopics = Object.freeze(
  Object.keys(schema.topics),
) as readonly OpenIceTopic[];
export function openIceBound(
  n: number | undefined,
  def: number,
  max: number,
): number {
  n ??= def;
  if (!Number.isSafeInteger(n) || n < 1 || n > max)
    throw new OpenIceError("input");
  return n;
}
export function openIceString(
  v: unknown,
  max: number,
  latin = false,
  empty = true,
): v is string {
  if (
    typeof v !== "string" ||
    (!empty && !v) ||
    /[\x00-\x1f\x7f-\x9f$]/.test(v) ||
    [...v].length > max
  )
    return false;
  for (const c of v) {
    const code = c.codePointAt(0)!;
    if ((code >= 0xd800 && code <= 0xdfff) || (latin && code > 255))
      return false;
  }
  return true;
}
const ipv4 = (v: unknown) =>
  typeof v === "string" &&
  /^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/.test(v) &&
  v.split(".").every((s) => Number(s) < 256) &&
  Number(v.split(".")[0]) < 224 &&
  v !== "0.0.0.0";
export function openIceReaders<const R extends OpenIceReaders>(input: R): R {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).length < 1 ||
    Object.keys(input).length > 32
  )
    throw new OpenIceError("input");
  const out: Record<string, unknown> = Object.create(null);
  for (const [name, spec] of Object.entries(input)) {
    if (
      !/^[A-Za-z][A-Za-z0-9_]{0,47}$/.test(name) ||
      !spec ||
      !openIceTopics.includes(spec.topic) ||
      (spec.reliability !== undefined &&
        !["best-effort", "reliable"].includes(spec.reliability)) ||
      (spec.durability !== undefined &&
        !["volatile", "transient-local"].includes(spec.durability))
    )
      throw new OpenIceError("input");
    const copy: Record<string, unknown> = {
      topic: spec.topic,
      reliability: spec.reliability ?? "best-effort",
      durability: spec.durability ?? "volatile",
    };
    for (const key of ["metricIds", "unitIds", "instanceIds"] as const)
      if (spec[key] !== undefined) {
        const values = spec[key];
        if (
          !["Numeric", "SampleArray"].includes(spec.topic) ||
          !Array.isArray(values) ||
          values.length < 1 ||
          values.length > 32 ||
          new Set(values).size !== values.length ||
          values.some((x) =>
            key === "instanceIds"
              ? !Number.isInteger(x) ||
                Number(x) < -2147483648 ||
                Number(x) > 2147483647
              : !openIceString(x, 64, true),
          )
        )
          throw new OpenIceError("input");
        copy[key] = Object.freeze([...values]);
      }
    out[name] = Object.freeze(copy);
  }
  return Object.freeze(out) as R;
}
export function openIceSelection<const R extends OpenIceReaders>(
  input: OpenIceSelection<R>,
): OpenIceSelection<R> {
  if (
    input?.wireProfile !== undefined &&
    !["idl", "published-xml"].includes(input.wireProfile)
  )
    throw new OpenIceError("input");
  if (
    !input ||
    !Number.isInteger(input.domainId) ||
    input.domainId < 0 ||
    input.domainId > 232 ||
    !Array.isArray(input.partitions) ||
    input.partitions.length < 1 ||
    input.partitions.length > 16 ||
    input.partitions.some(
      (p) => !openIceString(p, 128) || /[\*?\[\]]/.test(p),
    ) ||
    !openIceString(input.uniqueDeviceIdentifier, 64, true, false) ||
    (input.patientMrn !== undefined &&
      !openIceString(input.patientMrn, 16, true, false))
  )
    throw new OpenIceError("input");
  const readers = openIceReaders(input.readers);
  if (
    Object.values(readers).some((r) => r.topic === "Patient") &&
    !input.patientMrn
  )
    throw new OpenIceError("input");
  for (const list of [input.peers, input.interfaces])
    if (
      list !== undefined &&
      (!Array.isArray(list) ||
        list.length < 1 ||
        list.length > 16 ||
        list.some((x) => !ipv4(x)))
    )
      throw new OpenIceError("input");
  return Object.freeze({
    domainId: input.domainId,
    partitions: Object.freeze([...input.partitions]),
    uniqueDeviceIdentifier: input.uniqueDeviceIdentifier,
    ...(input.patientMrn ? { patientMrn: input.patientMrn } : {}),
    readers,
    wireProfile: input.wireProfile ?? "idl",
    peers: Object.freeze([...(input.peers ?? ["127.0.0.1"])]),
    interfaces: Object.freeze([...(input.interfaces ?? ["127.0.0.1"])]),
    maxCacheSamples: openIceBound(input.maxCacheSamples, 64, 256),
    maxInstances: openIceBound(input.maxInstances, 16, 64),
  });
}
