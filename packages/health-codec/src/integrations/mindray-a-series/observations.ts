import {
  mindrayAseriesParseOptions,
  aSeriesMessage,
  aSeriesObx,
  aSeriesError,
} from "./message.js";
import { type PcdValue } from "../ihe-pcd/types.js";
import { field, populated, coded, split, codeIs } from "../ihe-pcd/fields.js";
import { decimalRational, pcdRational } from "../ihe-pcd/numeric.js";
import { observationValue } from "../ihe-pcd/values.js";
import { MindrayAseriesError as E } from "./types.js";
import type {
  MindrayAseriesObservationOptions,
  MindrayAseriesObservation,
  MindrayAseriesObservationReport,
  MindrayAseriesOrder,
  MindrayAseriesWaveform,
  MindrayAseriesWaveformValue,
} from "./observations-types.js";

/** Parse one explicitly selected03.03.00 Ethernet ORU/R01 body. Pure/no ACK/no I/O.
 * Uses the common lossless HL7/PCD lexical decoders,not the generic PCD waveform convention.
 * R40 alerts and optimized serial bodies are deliberately rejected;no fabricated MSH fields or rewriting. */
export function parseMindrayAseriesObservations(
  input: Uint8Array | import("../../clinical/hl7-v2.js").Hl7Message,
  options: MindrayAseriesObservationOptions,
): MindrayAseriesObservationReport {
  try {
    return parse(input, options);
  } catch (e) {
    return aSeriesError(e);
  }
}
function parse(
  input: Uint8Array | import("../../clinical/hl7-v2.js").Hl7Message,
  options: MindrayAseriesObservationOptions,
): MindrayAseriesObservationReport {
  const o = mindrayAseriesParseOptions(options);
  if (o.signal?.aborted) throw new E("aborted");
  const message = aSeriesMessage(input, o, "observations"),
    d = message.delimiters;
  type Order = Omit<MindrayAseriesOrder, "observationIndices"> & {
    observationIndices: number[];
  };
  const orders: Order[] = [],
    observations: MindrayAseriesObservation[] = [],
    unmodeled: number[] = [];
  let patient: number | null = null,
    visit: number | null = null,
    order: Order | undefined,
    totalSamples = 0;
  const paths: Map<string, number>[] = [];
  for (let index = 1; index < message.segments.length; index++) {
    if (o.signal?.aborted) throw new E("aborted");
    const s = message.segments[index],
      f = (n: number) => field(s.fields[n - 1]),
      fc = (n: number) => field(s.fields[n - 1], (v) => coded(v, d));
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
      if (patient === null) throw new E("format");
      const service = fc(4),
        c = populated(service);
      order = {
        index: orders.length,
        segmentIndex: index,
        kind:
          s.fields[3] === "CONTINUOUS WAVEFORM"
            ? "waveform"
            : codeIs(c, "182777000", "SCT")
              ? "observations"
              : "other",
        service,
        startTime: f(7),
        endTime: f(8),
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
      order.startTime,
      (raw, kind) => observationValue(raw, kind, d, o.maxSamples),
    );
    const { path, valueType, value, identifier, resultStatus } = observation,
      kind = populated(valueType) ?? "",
      map = paths[order.index];
    if (map.has(path.key)) throw new E("ambiguous");
    map.set(path.key, observations.length);
    if (
      identifier.presence !== "value" ||
      (order.kind === "observations" && resultStatus.presence !== "value")
    )
      throw new E("format");
    if (
      !kind &&
      !(
        valueType.presence === "empty" &&
        value.presence === "empty" &&
        populated(resultStatus) === "X"
      )
    )
      throw new E("format");
    if (value.presence === "value" && value.value.kind === "NA") {
      totalSamples += value.value.samples.length;
      if (totalSamples > o.maxTotalSamples) throw new E("capacity");
    }
    observations.push(observation);
    order.observationIndices.push(observation.index);
  }
  if (
    patient === null ||
    !orders.length ||
    orders.some((order) => !order.observationIndices.length)
  )
    throw new E("format");
  const waves: MindrayAseriesWaveform[] = [];
  for (const order of orders) {
    if (order.kind !== "waveform") continue;
    const rows = order.observationIndices.map((i) => observations[i]),
      facets = new Map<string, MindrayAseriesObservation[]>(),
      data = new Map<string, MindrayAseriesObservation>();
    for (const row of rows) {
      if (row.path.parts.length === 4 && populated(row.value)?.kind === "NA")
        data.set(row.path.key, row);
      else if (row.path.parts.length >= 5) {
        const base = row.path.parts.slice(0, 4).join(".");
        if (!facets.has(base)) facets.set(base, []);
        facets.get(base)!.push(row);
      }
    }
    for (const base of facets.keys())
      if (!data.has(base)) throw new E("format");
    for (const [base, row] of data) {
      const value = populated(row.value);
      if (value?.kind !== "NA") throw new E("format");
      const attrs = facets.get(base) ?? [],
        named = new Map<string, MindrayAseriesObservation>(),
        events: MindrayAseriesObservation[] = [];
      for (const a of attrs) {
        const c = populated(a.identifier),
          id = c && populated(c.identifier),
          text = c && populated(c.text),
          system = c && populated(c.codingSystem);
        // Code0 has two distinct meanings. Match its required reference text as well as system/id.
        const name =
          system !== "MDC"
            ? undefined
            : id === "0" && text === "MDC_ATTR_SAMP_RATE"
              ? "rate"
              : id === "2327"
                ? "resolution"
                : id === "262196"
                  ? "invalid"
                  : id === "0" && text === "MDC_ATTR_EVENT"
                    ? "event"
                    : undefined;
        if (!name || a.path.parts.length !== 5) continue;
        const v = populated(a.value);
        if (name === "event") {
          if (v?.kind !== "CWE") throw new E("format");
          events.push(a);
          continue;
        }
        if (v?.kind !== "NM") throw new E("format");
        if (named.has(name)) throw new E("ambiguous");
        named.set(name, a);
      }
      const get = (key: string) => {
        const v = named.get(key)?.value;
        return v?.presence === "value" && v.value.kind === "NM"
          ? field(v.value.decimal)
          : field(undefined);
      };
      waves.push(
        Object.freeze({
          orderIndex: order.index,
          observation: row as MindrayAseriesObservation<
            Extract<PcdValue, { kind: "NA" }>
          >,
          samples: value.samples,
          sampleRate: get("rate"),
          sampleRateUnits: named.get("rate")?.units ?? field(undefined),
          resolution: get("resolution"),
          units: named.get("resolution")?.units ?? field(undefined),
          invalidValue: get("invalid"),
          startTime: order.startTime,
          endTime: order.endTime,
          events: Object.freeze(events),
          facetIndices: Object.freeze(attrs.map((a) => a.index)),
        }),
      );
    }
  }
  return Object.freeze({
    kind: "observations",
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
    waveforms: Object.freeze(waves),
    unmodeledSegmentIndices: Object.freeze(unmodeled),
  });
}
/** Explicit exact amplitude projection: count*resolution,with the optional sentinel compared before scaling.
 * No Float32/64 rounding,NaN substitution,unit conversion or timestamp interpolation.
 * Missing resolution is unsupported;missing invalid sentinel means no invalid samples are inferred. */
export function mindrayAseriesWaveformValues(
  wave: MindrayAseriesWaveform,
): readonly MindrayAseriesWaveformValue[] {
  try {
    if (!wave || !Array.isArray(wave.samples) || wave.samples.length > 262144)
      throw new E("input");
    for (const f of [wave.resolution, wave.invalidValue]) {
      if (
        !f ||
        typeof f !== "object" ||
        !["absent", "empty", "null", "value"].includes(f.presence) ||
        (f.presence === "value" && typeof f.value !== "string")
      )
        throw new E("input");
    }
    const resolution = populated(wave.resolution),
      invalid = populated(wave.invalidValue);
    if (resolution === undefined) throw new E("unsupported");
    const scale = decimalRational(resolution),
      sentinel = invalid === undefined ? undefined : decimalRational(invalid);
    return Object.freeze(
      wave.samples.map((count) => {
        if (typeof count !== "string") throw new E("input");
        const v = decimalRational(count);
        if (
          sentinel &&
          v.numerator === sentinel.numerator &&
          v.denominator === sentinel.denominator
        )
          return Object.freeze({ kind: "invalid" as const, count });
        return Object.freeze({
          kind: "sample" as const,
          count,
          value: pcdRational(
            v.numerator * scale.numerator,
            v.denominator * scale.denominator,
          ),
        });
      }),
    );
  } catch (e) {
    return aSeriesError(e);
  }
}
