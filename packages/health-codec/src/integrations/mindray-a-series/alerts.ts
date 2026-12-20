import {
  mindrayAseriesParseOptions,
  aSeriesMessage,
  aSeriesObx,
  aSeriesError,
} from "./message.js";
import {
  field,
  populated,
  split,
  coded,
  entity,
  composite,
} from "../ihe-pcd/fields.js";
import { observationValue } from "../ihe-pcd/values.js";
import type { PcdValue, PcdField } from "../ihe-pcd/types.js";
import { MindrayAseriesError as E } from "./types.js";
import type { MindrayAseriesObservationOptions } from "./observations-types.js";
import type {
  MindrayAseriesAlertReport,
  MindrayAseriesAlertOrder,
  MindrayAseriesAlertObservation,
  MindrayAseriesAlert,
  MindrayAseriesNativeEnum,
  MindrayAseriesAlertLimits,
} from "./alerts-types.js";
export const mindrayAseriesAlertVocabulary = Object.freeze({
  phase: Object.freeze([
    "tpoint",
    "start",
    "continue",
    "end",
    "update",
    "escalate",
    "de-escalate",
    "reset",
    "inactivation",
    "acknowledged",
  ] as const),
  state: Object.freeze(["inactive", "active", "latched"] as const),
  inactivation: Object.freeze([
    "audio-paused",
    "audio-off",
    "alarm-paused",
    "alarm-off",
    "alert-acknowledged",
  ] as const),
  priority: Object.freeze(["PN", "PL", "PM", "PH"] as const),
  type: Object.freeze(["SP", "ST", "SA"] as const),
});
const facetIds = [
  "196616",
  null,
  "68481",
  "68482",
  "68483",
  "68484",
  "68485",
] as const;
const decimalPattern = "[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)",
  rangePattern = new RegExp(
    "^(" + decimalPattern + ")-(" + decimalPattern + ")$",
  ),
  boundPattern = new RegExp("^([<>])(" + decimalPattern + ")$");
const limits = (raw: string): MindrayAseriesAlertLimits => {
  if (raw.length > 513) return Object.freeze({ kind: "opaque", text: raw });
  const range = rangePattern.exec(raw),
    bound = boundPattern.exec(raw);
  if (range && range[1].length <= 256 && range[2].length <= 256)
    return Object.freeze({ kind: "range", low: range[1], high: range[2] });
  if (bound && bound[2].length <= 256)
    return bound[1] === "<"
      ? Object.freeze({ kind: "upper", high: bound[2] })
      : Object.freeze({ kind: "lower", low: bound[2] });
  return Object.freeze({ kind: "opaque", text: raw });
};
const enumeration = <T extends string>(
  raw: string,
  known: readonly T[],
): MindrayAseriesNativeEnum<T> =>
  Object.freeze(
    known.includes(raw as T)
      ? { kind: "known", value: raw as T }
      : { kind: "unknown", value: raw },
  );
/** Explicit03.03.00 Ethernet ORU/R40 parser. Preserves native alert facets/correlation and repeated ST fields.
 * No alarm-state inference across reports,patient ownership,ACK,device configuration or transport I/O. */
export function parseMindrayAseriesAlerts(
  input: Uint8Array | import("../../clinical/hl7-v2.js").Hl7Message,
  options: MindrayAseriesObservationOptions,
): MindrayAseriesAlertReport {
  try {
    return parse(input, options);
  } catch (e) {
    return aSeriesError(e);
  }
}
function parse(
  input: Uint8Array | import("../../clinical/hl7-v2.js").Hl7Message,
  options: MindrayAseriesObservationOptions,
): MindrayAseriesAlertReport {
  const o = mindrayAseriesParseOptions(options);
  if (o.signal?.aborted) throw new E("aborted");
  const message = aSeriesMessage(input, o, "alerts"),
    d = message.delimiters;
  type Order = Omit<MindrayAseriesAlertOrder, "observationIndices"> & {
    observationIndices: number[];
  };
  const orders: Order[] = [],
    observations: MindrayAseriesAlertObservation[] = [],
    unmodeled: number[] = [];
  let patient: number | null = null,
    visit: number | null = null,
    order: Order | undefined,
    total = 0;
  const paths: Map<string, number>[] = [];
  for (let index = 1; index < message.segments.length; index++) {
    if (o.signal?.aborted) throw new E("aborted");
    const s = message.segments[index],
      f = (n: number) => field(s.fields[n - 1]);
    if (s.name === "PID") {
      if (patient !== null || orders.length) throw new E("format");
      patient = index;
      continue;
    }
    if (s.name === "PV1") {
      if (patient === null || visit !== null || orders.length)
        throw new E("format");
      visit = index;
      continue;
    }
    if (s.name === "OBR") {
      const service = field(s.fields[3], (v) => coded(v, d)),
        c = populated(service);
      if (
        !c ||
        populated(c.identifier) !== "196616" ||
        populated(c.codingSystem) !== "MDC"
      )
        throw new E("unsupported");
      const parent = field(s.fields[28], (v) => composite(v, d)),
        pr = populated(parent);
      order = {
        index: orders.length,
        segmentIndex: index,
        service,
        fillerOrder: field(s.fields[2], (v) => entity(v, d)),
        preparedTime: f(7),
        parent,
        parentAlert: field(pr?.components[1], (v) =>
          entity(v, { ...d, component: d.subcomponent }),
        ),
        observationIndices: [],
      };
      orders.push(order);
      paths.push(new Map());
      continue;
    }
    if (s.name !== "OBX") {
      unmodeled.push(index);
      continue;
    }
    if (!order) throw new E("format");
    const observation = aSeriesObx(
      message,
      index,
      observations.length,
      order.index,
      order.preparedTime,
      (raw, kind) =>
        Object.freeze(
          split(raw, d.repetition, d.escape).map((v) => {
            const value = field(v, (raw) =>
              observationValue(raw, kind, d, o.maxSamples),
            );
            if (value.presence === "value" && value.value.kind === "NA") {
              total += value.value.samples.length;
              if (total > o.maxTotalSamples) throw new E("capacity");
            }
            return value;
          }),
        ),
    );
    const map = paths[order.index];
    if (map.has(observation.path.key)) throw new E("ambiguous");
    map.set(observation.path.key, observations.length);
    if (observation.resultStatus.presence !== "value") throw new E("format");
    observations.push(observation);
    order.observationIndices.push(observation.index);
  }
  if (!orders.length || orders.some((o) => !o.observationIndices.length))
    throw new E("format");
  const alerts: MindrayAseriesAlert[] = [];
  for (const order of orders) {
    const groups = new Map<string, MindrayAseriesAlertObservation[]>();
    for (const index of order.observationIndices) {
      const a = observations[index];
      if (a.path.parts.length < 5) continue;
      const base = a.path.parts.slice(0, 4).join(".");
      if (!groups.has(base)) groups.set(base, []);
      groups.get(base)!.push(a);
    }
    for (const [path, rows] of groups) {
      const facets = new Map<number, MindrayAseriesAlertObservation>();
      for (const a of rows) {
        if (a.path.parts.length !== 5) continue;
        const facet = Number(a.path.parts[4]);
        if (facet < 1 || facet > 7) continue;
        const id = populated(a.identifier),
          identifier = id && populated(id.identifier),
          system = id && populated(id.codingSystem);
        if (
          facet !== 2 &&
          (system !== "MDC" || identifier !== facetIds[facet - 1])
        )
          throw new E("format");
        if (facets.has(facet)) throw new E("ambiguous");
        const kind = populated(a.valueType),
          values = populated(a.value) ?? [];
        if (
          (facet === 1 && kind !== "CWE") ||
          (facet >= 3 && kind !== "ST") ||
          (facet === 2 &&
            kind !== undefined &&
            !["NM", "SN", "CWE"].includes(kind))
        )
          throw new E("format");
        if (values.length > (facet === 5 ? 3 : 1)) throw new E("format");
        facets.set(facet, a);
      }
      const native = (facet: number) =>
        facets.get(facet)?.value ??
        field<readonly PcdField<PcdValue>[]>(undefined);
      const text = <T extends string>(
        facet: number,
        known: readonly T[],
      ): PcdField<MindrayAseriesNativeEnum<T>> =>
        field(native(facet).raw, (raw) => {
          const v = populated(
            populated(native(facet))?.[0] ?? field<PcdValue>(undefined),
          );
          if (!v || v.kind !== "ST") throw new E("format");
          return enumeration(v.text, known);
        });
      const event = field(native(1).raw, () => {
        const v = populated(
          populated(native(1))?.[0] ?? field<PcdValue>(undefined),
        );
        if (v?.kind !== "CWE") throw new E("format");
        return v.coded;
      });
      const e = populated(event),
        eventId = e && populated(e.identifier),
        eventSystem = e && populated(e.codingSystem),
        source = facets.get(2) ?? null;
      const inactive = field(native(5).raw, () =>
        Object.freeze(
          (populated(native(5)) ?? []).map((v) =>
            field(v.raw, () => {
              const value = populated(v);
              if (value?.kind !== "ST") throw new E("format");
              return enumeration(
                value.text,
                mindrayAseriesAlertVocabulary.inactivation,
              );
            }),
          ),
        ),
      );
      alerts.push(
        Object.freeze({
          orderIndex: order.index,
          path,
          event,
          threshold:
            eventSystem === "MDC" && eventId === "196652"
              ? "high"
              : eventSystem === "MDC" && eventId === "196674"
                ? "low"
                : null,
          source,
          limits: field(source?.referenceRange.raw, limits),
          phase: text(3, mindrayAseriesAlertVocabulary.phase),
          state: text(4, mindrayAseriesAlertVocabulary.state),
          inactivation: inactive,
          priority: text(6, mindrayAseriesAlertVocabulary.priority),
          type: text(7, mindrayAseriesAlertVocabulary.type),
          facetIndices: Object.freeze(rows.map((r) => r.index)),
        }),
      );
    }
  }
  return Object.freeze({
    kind: "alerts",
    profile: o.profile,
    transport: "ethernet",
    message,
    patientSegmentIndex: patient,
    visitSegmentIndex: visit,
    orders: Object.freeze(
      orders.map((o) =>
        Object.freeze({
          ...o,
          observationIndices: Object.freeze(o.observationIndices),
        }),
      ),
    ),
    observations: Object.freeze(observations),
    alerts: Object.freeze(alerts),
    unmodeledSegmentIndices: Object.freeze(unmodeled),
  });
}
