import { aSeriesTermRecords } from "./catalog-data.js";
import { pcdPath } from "../ihe-pcd/fields.js";
import { MindrayAseriesError as E } from "./types.js";
import { aSeriesError } from "./message.js";
/** Audited Appendix B facts for the explicit03.03.00 layout. Read-only candidates,not a device capability assertion.
 * In particular an id/system/path can have multiple reference names. No preferred candidate is chosen.
 * Units are retained as their own catalog category,not applied to incoming observations. */
export const mindrayAseriesCatalog = /* @__PURE__ */ (() =>
  Object.freeze(
    aSeriesTermRecords.map((row) =>
      Object.freeze({ ...row, sourcePages: Object.freeze(row.sourcePages) }),
    ),
  ))();
export type MindrayAseriesTerm = (typeof mindrayAseriesCatalog)[number];
export type MindrayAseriesTermKind = MindrayAseriesTerm["kind"];
export type MindrayAseriesMeasurementId = Extract<
  MindrayAseriesTerm,
  { kind: "measurement" }
>["identifier"];
export type MindrayAseriesSettingId = Extract<
  MindrayAseriesTerm,
  { kind: "setting" }
>["identifier"];
export type MindrayAseriesWaveformId = Extract<
  MindrayAseriesTerm,
  { kind: "waveform" }
>["identifier"];
export type MindrayAseriesVentilationModeId = Extract<
  MindrayAseriesTerm,
  { kind: "ventilation-mode-value" }
>["identifier"];
export interface MindrayAseriesTermQuery<
  K extends MindrayAseriesTermKind = MindrayAseriesTermKind,
> {
  readonly kind: K;
  /** Native identifier strings;unknown ids simply return no candidates. No code-system guessing. */
  readonly identifier?: string;
  readonly codingSystem?: string;
  readonly referenceId?: string;
  /** Full4component MVCI;leading zeros compare numerically. Omit for value/unit categories. */
  readonly path?: string;
  readonly threshold?: "high" | "low";
}
/** Explicit lookup only,no per-sample catalog work/history. Supply kind and as much native identity as available.
 * Returns every matching functional term. Empty/multiple results remain the host's decision;no meaning is invented. */
export function findMindrayAseriesTerms<K extends MindrayAseriesTermKind>(
  query: MindrayAseriesTermQuery<K>,
): readonly Extract<MindrayAseriesTerm, { kind: K }>[] {
  try {
    if (!query || typeof query !== "object" || Array.isArray(query))
      throw new E("input");
    const descriptors = Object.getOwnPropertyDescriptors(query),
      allowed = [
        "kind",
        "identifier",
        "codingSystem",
        "referenceId",
        "path",
        "threshold",
      ];
    if (
      Reflect.ownKeys(descriptors).some(
        (k) => typeof k !== "string" || !allowed.includes(k),
      ) ||
      Object.values(descriptors).some((d) => !("value" in d))
    )
      throw new E("input");
    const q = Object.fromEntries(
      Object.entries(descriptors).map(([k, d]) => [k, d.value]),
    );
    if (!mindrayAseriesCatalog.some((t) => t.kind === q.kind))
      throw new E("input");
    for (const key of allowed.slice(1))
      if (
        q[key] !== undefined &&
        (typeof q[key] !== "string" || q[key].length > 256)
      )
        throw new E("input");
    if (
      q.threshold !== undefined &&
      q.threshold !== "high" &&
      q.threshold !== "low"
    )
      throw new E("input");
    let path: string | undefined;
    if (q.path !== undefined) {
      const parsed = pcdPath(q.path);
      if (parsed.parts.length !== 4) throw new E("input");
      path = parsed.key;
    }
    return Object.freeze(
      mindrayAseriesCatalog.filter(
        (t) =>
          t.kind === q.kind &&
          (q.identifier === undefined || t.identifier === q.identifier) &&
          (q.codingSystem === undefined || t.codingSystem === q.codingSystem) &&
          (q.referenceId === undefined || t.referenceId === q.referenceId) &&
          (path === undefined || t.path === path) &&
          (q.threshold === undefined || t.threshold === q.threshold),
      ),
    ) as readonly Extract<MindrayAseriesTerm, { kind: K }>[];
  } catch (e) {
    return aSeriesError(e);
  }
}
