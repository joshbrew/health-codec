import type {
  PcdOrder,
  PcdObservation,
  PcdWaveform,
  PcdWaveformAttributeName,
  PcdCoded,
} from "./types.js";
import { pcdWaveformAttributes } from "./attributes.js";
import { fail, populated, codeIs, integer, field } from "./fields.js";
const phases = new Set([
  "tpoint",
  "start",
  "continue",
  "end",
  "start-only",
  "present",
  "update",
  "start-implied",
  "end-implied",
]);
function attribute(o: PcdObservation): PcdWaveformAttributeName | undefined {
  const found = Object.entries(pcdWaveformAttributes).filter(([, a]) =>
    codeIs(populated(o.identifier), a.identifier, "MDC"),
  );
  if (found.length > 1) fail("ambiguous");
  if (!found.length) return;
  const [name, a] = found[0];
  const value = populated(o.value);
  if (value && value.kind !== a.type) fail("format");
  return name as PcdWaveformAttributeName;
}
export const isPcdAnnotation = (o: PcdObservation) => {
  const v = populated(o.value);
  return v?.kind === "ST" && phases.has(v.text);
};
const numeric = (o: PcdObservation | undefined) => {
  const v = o && populated(o.value);
  return v?.kind === "NM" ? v.decimal : undefined;
};
export function waveforms(
  orders: readonly PcdOrder[],
  observations: readonly PcdObservation[],
): readonly PcdWaveform[] {
  const result: PcdWaveform[] = [];
  for (const order of orders) {
    if (!order.waveformKind) continue;
    const rows = order.observationIndices.map((i) => observations[i]),
      waves = rows.filter(
        (o) => o.path.level === "metric" && populated(o.value)?.kind === "NA",
      ),
      firstWave = waves[0]?.index ?? Infinity;
    const byKey = new Map(rows.map((o) => [o.path.key, o])),
      attributes = new Map<string, Map<PcdWaveformAttributeName, number>>(),
      facets = new Map<string, number[]>(),
      children = new Map<string, number[]>(),
      conditionsCache = new Map<
        number,
        readonly {
          observationIndex: number;
          sampleValue: string;
          event: PcdCoded;
        }[]
      >();
    for (const o of rows) {
      if (o.path.parts.length < 5) continue;
      const base = o.path.parts.slice(0, 4).join("."),
        parent = o.path.parts.slice(0, -1).join(".");
      if (!facets.has(base)) facets.set(base, []);
      facets.get(base)!.push(o.index);
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent)!.push(o.index);
      const name = o.path.parts.length === 5 ? attribute(o) : undefined;
      if (!name) continue;
      if (o.path.parts[3] === "0") {
        if (o.index >= firstWave) fail("format");
      } else {
        const wave = byKey.get(base);
        if (
          !wave ||
          populated(wave.value)?.kind !== "NA" ||
          wave.index >= o.index
        )
          fail("format");
      }
      if (!attributes.has(base)) attributes.set(base, new Map());
      const map = attributes.get(base)!;
      if (map.has(name)) fail("ambiguous");
      map.set(name, o.index);
    }
    for (const o of waves) {
      const value = populated(o.value);
      if (value?.kind !== "NA") return fail("format");
      for (const n of value.samples) integer(n);
      const globalKey = [...o.path.parts.slice(0, 3), "0"].join("."),
        global =
          attributes.get(globalKey) ??
          new Map<PcdWaveformAttributeName, number>(),
        local =
          attributes.get(o.path.key) ??
          new Map<PcdWaveformAttributeName, number>(),
        effective = new Map(global);
      // Sampling forms and resolution forms express one concept;local alternatives replace global alternatives together.
      if (local.has("samplePeriod") || local.has("sampleRate")) {
        effective.delete("samplePeriod");
        effective.delete("sampleRate");
      }
      if (
        local.has("measurementResolution") ||
        local.has("numericResolution")
      ) {
        effective.delete("measurementResolution");
        effective.delete("numericResolution");
      }
      for (const [k, i] of local) effective.set(k, i);
      const encodingIndex = effective.get("encoding"),
        encodingValue =
          encodingIndex === undefined
            ? undefined
            : numeric(observations[encodingIndex]);
      if (
        encodingIndex !== undefined &&
        (encodingValue === undefined ||
          !/^[+-]?(?:0+(?:\.0*)?|\.0+)$/.test(encodingValue))
      )
        fail("unsupported");
      const sampleCount = effective.get("sampleCount");
      if (sampleCount !== undefined) {
        const n = numeric(observations[sampleCount]);
        if (n !== undefined) {
          integer(n);
          if (BigInt(n) < 0n) fail("format");
        }
      }
      const resolutionIndex =
          effective.get("measurementResolution") ??
          effective.get("numericResolution"),
        resolutionObservation =
          resolutionIndex === undefined
            ? undefined
            : observations[resolutionIndex];
      const resolution: PcdWaveform["resolution"] = Object.freeze(
        resolutionObservation
          ? {
              source: "attribute",
              observationIndex: resolutionIndex!,
              value: field(numeric(resolutionObservation)),
              units: resolutionObservation.units,
            }
          : {
              source:
                o.units.presence === "value" ? "waveform-units" : "absent",
              observationIndex: o.units.presence === "value" ? o.index : null,
              value: field(undefined),
              units: o.units,
            },
      );
      const dataRangeIndex = effective.get("dataRange");
      let conditions: readonly {
        observationIndex: number;
        sampleValue: string;
        event: PcdCoded;
      }[] =
        dataRangeIndex === undefined
          ? []
          : (conditionsCache.get(dataRangeIndex) ?? []);
      if (
        dataRangeIndex !== undefined &&
        !conditionsCache.has(dataRangeIndex)
      ) {
        const decoded: {
          observationIndex: number;
          sampleValue: string;
          event: PcdCoded;
        }[] = [];
        const range = observations[dataRangeIndex];
        for (const i of children.get(range.path.key) ?? []) {
          const c = observations[i],
            number = numeric(c),
            event = populated(c.identifier);
          if (
            number === undefined ||
            !event ||
            (populated(event.codingSystem) !== "MDC" &&
              populated(event.alternateCodingSystem) !== "MDC")
          )
            continue;
          integer(number);
          decoded.push(
            Object.freeze({ observationIndex: i, sampleValue: number, event }),
          );
          if (decoded.length > 256) fail("capacity");
        }
        conditions = Object.freeze(decoded);
        conditionsCache.set(dataRangeIndex, conditions);
      }
      const attrIndices = [...global.values(), ...local.values()],
        conditionIndices = new Set(conditions.map((c) => c.observationIndex)),
        annotations = (facets.get(o.path.key) ?? []).filter((i) =>
          isPcdAnnotation(observations[i]),
        );
      const annotationSet = new Set(annotations),
        attributeSet = new Set(attrIndices);
      const unrecognized = (facets.get(o.path.key) ?? []).filter(
        (i) =>
          !attributeSet.has(i) &&
          !conditionIndices.has(i) &&
          !annotationSet.has(i),
      );
      const sampling = [
        effective.get("samplePeriod"),
        effective.get("sampleRate"),
      ].filter(
        (i): i is number =>
          i !== undefined && numeric(observations[i]) !== undefined,
      );
      let timing: PcdWaveform["timing"];
      if (o.observationTime.presence === "value" && sampling.length)
        timing = {
          option: 1,
          start: o.observationTime,
          startSource: "obx-14",
          samplingAttributeIndices: Object.freeze(sampling),
        };
      else if (order.startTime.presence === "value" && sampling.length)
        timing = {
          option: 2,
          start: order.startTime,
          startSource: "obr-7",
          samplingAttributeIndices: Object.freeze(sampling),
        };
      else if (
        order.startTime.presence === "value" &&
        order.endTime.presence === "value"
      )
        timing = {
          option: 3,
          start: order.startTime,
          end: order.endTime,
          startSource: "obr-7",
        };
      else timing = { option: null, reason: "missing-timing" };
      result.push(
        Object.freeze({
          observationIndex: o.index,
          orderIndex: order.index,
          patientResultIndex: o.patientResultIndex,
          samples: value.samples,
          attributes: Object.freeze(Object.fromEntries(effective)),
          globalAttributeIndices: Object.freeze([...global.values()]),
          localAttributeIndices: Object.freeze([...local.values()]),
          unrecognizedFacetIndices: Object.freeze(unrecognized),
          encoding: Object.freeze({
            code: "0",
            source: encodingIndex === undefined ? "default" : "obx",
            observationIndex: encodingIndex ?? null,
          }),
          resolution,
          technicalConditions: Object.freeze(conditions),
          annotationIndices: Object.freeze(annotations),
          timing: Object.freeze(timing),
        }),
      );
    }
  }
  return Object.freeze(result);
}
