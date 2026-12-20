import type { PcdWaveformAttributeName } from "./types.js";
/** Functional identifiers audited against WCM1.3 Table X.Y.2-2 and its attribute tables. No terminology database is bundled. */
export const pcdWaveformAttributes = Object.freeze({
  samplePeriod: {
    identifier: "67981",
    refId: "MDC_ATTR_TIME_PD_SAMP",
    type: "NM",
  },
  sampleRate: {
    identifier: "68320",
    refId: "MDC_ATTR_SAMPLE_RATE",
    type: "NM",
  },
  sampleCount: {
    identifier: "68321",
    refId: "MDC_ATTR_SAMPLE_COUNT",
    type: "NM",
  },
  measurementResolution: {
    identifier: "67945",
    refId: "MDC_ATTR_SA_MSMT_RES",
    type: "NM",
  },
  numericResolution: {
    identifier: "67917",
    refId: "MDC_ATTR_NU_MSMT_RES",
    type: "NM",
  },
  encoding: { identifier: "68322", refId: "MDC_ATTR_WAV_ENCODING", type: "NM" },
  dataRange: { identifier: "68323", refId: "MDC_ATTR_DATA_RANGE", type: "NR" },
  filters: {
    identifier: "68162",
    refId: "MDC_ATTR_FILTER_LABEL_STRING",
    type: "ST",
  },
  sweepSpeed: {
    identifier: "67967",
    refId: "MDC_ATTR_SPD_SWEEP_DEFAULT",
    type: "NM",
  },
  grid: { identifier: "68324", refId: "MDC_ATTR_GRID_VIS", type: "NA" },
  color: { identifier: "68325", refId: "MDC_ATTR_VIS_COLOR", type: "NA" },
  scaleRange: {
    identifier: "68326",
    refId: "MDC_ATTR_SCALE_RANGE",
    type: "NR",
  },
  scaleRangeSize: {
    identifier: "68327",
    refId: "MDC_ATTR_SCALE_RANGE_SIZE",
    type: "NM",
  },
  physiologicalRange: {
    identifier: "68328",
    refId: "MDC_ATTR_PHYS_RANGE",
    type: "NR",
  },
} satisfies Record<
  PcdWaveformAttributeName,
  { identifier: string; refId: string; type: string }
>);
for (const v of Object.values(pcdWaveformAttributes)) Object.freeze(v);
export const pcdProfileOid = "1.3.6.1.4.1.19376.1.6.1.1.1";
