import type { MindrayAseriesReading, MindrayAseriesMetric, MindrayAseriesSelection } from "./feed-types.js";
/** Select several metrics from one already-read report. No I/O,extra copies,clinical/quality filtering or default measurements.
 * Identity requires source code system,id and full canonical containment. Unknown/native settings/alerts stay in reading.report.
 * Pressure selects ventilation pressures and airway-pressure waveform;respiration includes audited ventilation/gas measurements/waves.
 * Alert-only reports produce empty selected arrays with done=false;checked EOF has done=true. Nothing is silently consumed/skipped. */
export declare function selectMindrayAseriesMetrics<const Metrics extends readonly MindrayAseriesMetric[]>(reading: MindrayAseriesReading, metrics: Metrics): MindrayAseriesSelection<Metrics[number]>;
