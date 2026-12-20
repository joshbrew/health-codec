import {
  parsePcdReport,
  selectPcdMetrics,
  pcdTimestamp,
  pcdWaveformClock,
  pcdWaveformSamples,
  pcdDevice,
  type PcdConnection,
  type PcdReport,
} from "../dist/clinical/ihe-pcd.js";
import { createHealthApi } from "../dist/api/index.js";
const report = parsePcdReport(new Uint8Array());
const selected = selectPcdMetrics(report, {
  ecg: { type: "NA", code: { identifier: "131329", codingSystem: "MDC" } },
  heartRate: {
    type: "NM",
    code: { identifier: "147842", codingSystem: "MDC" },
  },
});
const wave = selected.ecg[0]?.value;
if (wave?.presence === "value") {
  const samples: readonly string[] = wave.value.samples;
  // @ts-expect-error An NA value is not a scalar NM.
  wave.value.decimal;
}
const hr = selected.heartRate[0]?.value;
if (hr?.presence === "value") {
  const value: string = hr.value.decimal;
  // @ts-expect-error Decimal values remain exact lexical strings.
  const rounded: number = hr.value.decimal;
}
const numeric: Float64Array = pcdWaveformSamples(report.waveforms[0]);
const exact: readonly bigint[] = pcdWaveformSamples(report.waveforms[0], {
  format: "bigint",
});
const timestamp: bigint | null = pcdTimestamp(
  "20261024120000+0000",
).utcNanoseconds;
const clock = pcdWaveformClock(report, report.waveforms[0]);
if (clock.status === "resolved") {
  const denominator: bigint = clock.samplePeriodSeconds.denominator;
}
const api = createHealthApi({
    feed: pcdDevice({
      connect: async (
        _setup: { name: string },
        _signal,
      ): Promise<PcdConnection> => {
        throw Error("fixture");
      },
    }),
  }),
  feed = await api.start("feed", { name: "fixture" }),
  result = await feed.getEvents();
if (result.status === "ok") {
  const native: PcdReport | null = result.data.events;
}
// @ts-expect-error Only .api is canonical.
feed.specific;
void [numeric, exact, timestamp];
