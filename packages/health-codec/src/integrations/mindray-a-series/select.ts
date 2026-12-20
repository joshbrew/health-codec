import { mindrayAseriesCatalog } from "./catalog.js";
import { populated } from "../ihe-pcd/fields.js";
import { MindrayAseriesError as E } from "./types.js";
import type {
  MindrayAseriesReading,
  MindrayAseriesMetric,
  MindrayAseriesSelection,
  MindrayAseriesMetricData,
} from "./feed-types.js";
const pressureIds = new Set(["151793", "151819", "151784", "151976", "151792"]);
const identities = /* @__PURE__ */ (() => {
  const identities = new Map<string, readonly MindrayAseriesMetric[]>();
  for (const term of mindrayAseriesCatalog) {
    if (term.kind !== "measurement" && term.kind !== "waveform") continue;
    const metrics: MindrayAseriesMetric[] =
      term.identifier === "188736" ? ["weight"] : ["respiration"];
    if (pressureIds.has(term.identifier)) metrics.push("pressure");
    identities.set(
      [term.codingSystem, term.identifier, term.path].join("|"),
      Object.freeze(metrics),
    );
  }
  return identities;
})();
/** Select several metrics from one already-read report. No I/O,extra copies,clinical/quality filtering or default measurements.
 * Identity requires source code system,id and full canonical containment. Unknown/native settings/alerts stay in reading.report.
 * Pressure selects ventilation pressures and airway-pressure waveform;respiration includes audited ventilation/gas measurements/waves.
 * Alert-only reports produce empty selected arrays with done=false;checked EOF has done=true. Nothing is silently consumed/skipped. */
export function selectMindrayAseriesMetrics<
  const Metrics extends readonly MindrayAseriesMetric[],
>(
  reading: MindrayAseriesReading,
  metrics: Metrics,
): MindrayAseriesSelection<Metrics[number]> {
  if (
    !reading ||
    typeof reading !== "object" ||
    typeof reading.done !== "boolean" ||
    !Array.isArray(metrics) ||
    !metrics.length ||
    metrics.length > 3 ||
    new Set(metrics).size !== metrics.length ||
    metrics.some((m) => !["respiration", "pressure", "weight"].includes(m)) ||
    (reading.done ? reading.report !== null : !reading.report)
  )
    throw new E("input");
  const selected = new Map<
    MindrayAseriesMetric,
    {
      observations: MindrayAseriesMetricData["observations"][number][];
      waveforms: MindrayAseriesMetricData["waveforms"][number][];
    }
  >();
  for (const metric of metrics)
    selected.set(metric, { observations: [], waveforms: [] });
  const report = reading.report;
  if (report?.kind === "observations") {
    const classify = (
      observation: MindrayAseriesMetricData["observations"][number],
    ) => {
      const c = populated(observation.identifier);
      return c
        ? identities.get(
            [
              populated(c.codingSystem),
              populated(c.identifier),
              observation.path.key,
            ].join("|"),
          )
        : undefined;
    };
    const waveIndices = new Set(
      report.waveforms.map((w) => w.observation.index),
    );
    for (const observation of report.observations) {
      if (waveIndices.has(observation.index)) continue;
      for (const metric of classify(observation) ?? [])
        selected.get(metric)?.observations.push(observation);
    }
    for (const wave of report.waveforms)
      for (const metric of classify(wave.observation) ?? [])
        selected.get(metric)?.waveforms.push(wave);
  }
  const result: Record<string, unknown> = { done: reading.done };
  for (const [metric, rows] of selected)
    result[metric] = Object.freeze({
      observations: Object.freeze(rows.observations),
      waveforms: Object.freeze(rows.waveforms),
    });
  return Object.freeze(result) as MindrayAseriesSelection<Metrics[number]>;
}
